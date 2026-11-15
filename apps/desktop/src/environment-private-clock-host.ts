import fs from "node:fs";
import path from "node:path";
import { PRIVATE_CLOCK_INSTALL_REVIEW } from "../../../shared/environment-private-install";
import predecessorReview from "../environment-packages/system-clock/reviewed-private.json";
import { NativePrivateEnvironmentInstaller } from "./environment-private-install";
import { capturePrivateInstallContext } from "./environment-private-access";
import { capturePrivateClockRuntimeContext, type PrivateClockRuntimeContext } from "./environment-private-runtime-access";
import { EnvironmentPackageInstallationStore, type EnvironmentPackageOwner, type EnvironmentPackageInstallation } from "./environment-package-installation";
import { packageHash, type ReviewedEnvironmentPackage } from "./environment-package-archive";
import { EnvironmentClockSupervisor, EnvironmentClockError } from "./environment-clock-supervisor";
import { EnvironmentClockNativeStaging } from "./environment-clock-native-staging";
import { WindowsClockNativeRunner } from "./environment-clock-native-runner";
import { WindowsPreparedClockSession } from "./environment-clock-prepared-runner";
import { EnvironmentClockObservationJournal, type ClockObservationDiscovery, type ClockObservationHistory, type ClockObservationReceipt } from "./environment-clock-observation-journal";
import type { ActiveDesktopAccount } from "./active-account-session";

type Input = {
  userDataPath: string; deviceId: string;
  runtime: { executable: string; sha256: string; helperPath: string; helperSha256: string };
  // Trusted candidate configuration only; never inferred from a service policy.
  preparedHelper?: { path: string; sha256: string };
  featureEnabled: () => boolean; runtimeEnabled: () => boolean;
  readAccount: () => Promise<ActiveDesktopAccount>;
  readPolicy: () => Promise<unknown>; readRuntimePolicy: () => Promise<unknown>;
  selectArchive: () => Promise<string | null>; now?: () => Date;
};
type Prepared = { context: PrivateClockRuntimeContext; entryPath: string; installation: EnvironmentPackageInstallation;
  session: WindowsPreparedClockSession; abort: AbortController };
type Operation = { epoch: number; abort: AbortController; context?: PrivateClockRuntimeContext; prepared?: Prepared };
// The desktop app's single-instance lock remains required across processes.
const liveHosts = new Set<string>();
const fail = (code: string): never => { throw new EnvironmentClockError(code); };
const ownerOf = (context: PrivateClockRuntimeContext): EnvironmentPackageOwner =>
  ({ profileId: context.account.profileId, deviceId: context.deviceId });
const ownerKey = (owner: EnvironmentPackageOwner) => packageHash(JSON.stringify([owner.profileId, owner.deviceId]));
const admissionWait = <T>(promise: Promise<T>, signal: AbortSignal): Promise<T> => new Promise((resolve, reject) => {
  const abort = () => reject(signal.reason instanceof EnvironmentClockError ? signal.reason : new EnvironmentClockError("clock_stopped"));
  if (signal.aborted) { promise.catch(() => {}); abort(); return; }
  signal.addEventListener("abort", abort, { once: true });
  promise.then(resolve, reject).finally(() => signal.removeEventListener("abort", abort));
});

/** Trusted native composition, not yet a renderer capability. The caller must
 * supply a reviewed helper/runtime distribution; no user launch parameters or
 * provider environment enter this host. Runtime policy alone cannot create it. */
export class NativePrivateClockHost {
  readonly installer: NativePrivateEnvironmentInstaller;
  private readonly input: Input;
  private readonly review: ReviewedEnvironmentPackage = { ...structuredClone(PRIVATE_CLOCK_INSTALL_REVIEW),
    schema: "casimirbot.environment_package_review.v1", privateOnly: true };
  private readonly supervisor: EnvironmentClockSupervisor;
  private readonly owners = new Map<string, EnvironmentPackageOwner>();
  private active?: Operation;
  private epoch = 0;
  private closed = false;
  private closing?: Promise<void>;
  private stopping?: Promise<void>;
  private pendingPreparation?: Promise<void>;
  private prepared?: Prepared;
  private mutation?: symbol;
  private cleanupUnconfirmed = false;
  private readonly registryKey: string;

  constructor(input: Input) {
    this.input = { ...input, runtime: { ...input.runtime }, preparedHelper: input.preparedHelper && { ...input.preparedHelper } };
    if (!path.isAbsolute(input.userDataPath)) fail("clock_host_path_invalid");
    this.registryKey = fs.realpathSync(input.userDataPath).toLowerCase();
    if (liveHosts.has(this.registryKey)) fail("clock_host_already_owned");
    this.supervisor = new EnvironmentClockSupervisor({ executable: this.input.runtime.executable,
      review: this.review, now: () => this.input.now?.() ?? new Date(),
      observationJournal: new EnvironmentClockObservationJournal(this.input.userDataPath),
      resolveEntry: async (owner, review) => {
        const operation = this.operation(owner), context = operation.context!;
        const store = new EnvironmentPackageInstallationStore({ userDataPath: this.input.userDataPath,
          now: () => this.input.now?.() ?? new Date(),
          authorize: async who => {
            if (ownerKey(who) !== ownerKey(ownerOf(context))) fail("clock_installation_mismatch");
            await capturePrivateInstallContext(this.access(), context); this.check(operation);
          }, stopAndFence: (who, packageId) => this.supervisor.acquireMutationFence(who, packageId) });
        const entry = await store.resolveNativeEntry(owner, review); this.check(operation);
        if (operation.prepared && (entry.entryPath !== operation.prepared.entryPath ||
          entry.installation.installationRef !== operation.prepared.installation.installationRef)) fail("clock_installation_mismatch");
        return entry;
      },
      authorize: async owner => {
        const operation = this.operation(owner);
        await capturePrivateClockRuntimeContext(this.access(), operation.context); this.check(operation);
      },
      processRunner: { run: async input => {
        const operation = this.operation(), context = operation.context!;
        if (this.input.preparedHelper) {
          if (!operation.prepared || this.prepared !== operation.prepared) return fail("clock_preparation_required");
          return operation.prepared.session.run(input);
        }
        const staging = new EnvironmentClockNativeStaging({ userDataPath: this.input.userDataPath,
          owner: ownerOf(context), review: this.review, runtimePath: this.input.runtime.executable,
          runtimeSha256: this.input.runtime.sha256, now: () => this.input.now?.() ?? new Date() });
        const runner = new WindowsClockNativeRunner({ helperPath: this.input.runtime.helperPath,
          helperSha256: this.input.runtime.helperSha256, runtimeSha256: this.input.runtime.sha256,
          entrySha256: this.review.files[this.review.entryPoint], resolveLeaseRoot: async entryPath => {
            this.check(operation); return staging.prepare(entryPath);
          } });
        return runner.run(input);
      } },
    });
    this.installer = new NativePrivateEnvironmentInstaller({ userDataPath: this.input.userDataPath,
      deviceId: this.input.deviceId, executable: this.input.runtime.executable,
      featureEnabled: () => !this.closed && !this.closing && this.input.featureEnabled(), readAccount: () => this.input.readAccount(),
      readPolicy: () => this.input.readPolicy(), selectArchive: () => this.input.selectArchive(),
      now: () => this.input.now?.() ?? new Date(), lifecycle: { acquireMutationFence: (owner, packageId) => this.acquireMutationFence(owner, packageId) } });
    liveHosts.add(this.registryKey);
  }
  private access() {
    return { review: this.review, readDeviceId: () => this.input.deviceId,
      featureEnabled: () => !this.closed && !this.closing && this.input.featureEnabled(),
      runtimeEnabled: () => !this.closed && !this.closing && this.input.runtimeEnabled(),
      readAccount: () => this.input.readAccount(), readPolicy: () => this.input.readPolicy(),
      readRuntimePolicy: () => this.input.readRuntimePolicy(), now: () => this.input.now?.() ?? new Date() };
  }
  private check(operation: Operation): void {
    if (this.closed || this.active !== operation || operation.epoch !== this.epoch || operation.abort.signal.aborted) fail("clock_stopped");
  }
  private operation(owner?: EnvironmentPackageOwner): Operation {
    const operation = this.active;
    if (!operation?.context) return fail("clock_runtime_context_required");
    this.check(operation);
    if (owner && ownerKey(owner) !== ownerKey(ownerOf(operation.context))) fail("clock_installation_mismatch");
    return operation;
  }
  private available(): void {
    if (this.closed || this.closing) fail("clock_host_closed");
    if (this.mutation || this.cleanupUnconfirmed || [...this.owners.values()].some(owner => this.supervisor.status(owner).fenced)) fail("clock_fenced");
    if (this.active || this.stopping) fail("clock_busy");
  }
  private remember(context: PrivateClockRuntimeContext): EnvironmentPackageOwner {
    const owner = ownerOf(context), key = ownerKey(owner);
    if (!this.owners.has(key) && this.owners.size >= 32) fail("clock_host_owner_limit");
    this.owners.set(key, owner); return owner;
  }
  private async discardPrepared(held = this.prepared): Promise<void> {
    if (!held) return;
    held.abort.abort(new EnvironmentClockError("clock_stopped"));
    try { await held.session.stop(); }
    catch { this.cleanupUnconfirmed = true; return fail("clock_stop_unconfirmed"); }
    if (this.prepared === held) this.prepared = undefined;
  }
  private async acquireMutationFence(owner: EnvironmentPackageOwner, packageId: string): Promise<() => void> {
    if (packageId !== this.review.packageId) return fail("clock_package_mismatch");
    if (this.closed || this.closing || this.mutation || this.cleanupUnconfirmed) return fail("clock_fenced");
    const token = Symbol("host-mutation"); this.mutation = token;
    // Held before yielding: no new preparation can race the stop/fence interval.
    await this.stop();
    const release = await this.supervisor.acquireMutationFence(owner, packageId);
    return () => { release(); if (this.mutation === token) this.mutation = undefined; };
  }
  async prepare(): Promise<{ ready: true; installationRef: string }> {
    this.available();
    const helper = this.input.preparedHelper;
    if (!helper) return fail("clock_preparation_unavailable");
    if (this.prepared && this.prepared.session.status().phase !== "closed") return fail("clock_busy");
    const operation: Operation = { epoch: this.epoch, abort: new AbortController() }; this.active = operation;
    let finish!: () => void;
    const done = new Promise<void>(resolve => { finish = resolve; }); this.pendingPreparation = done;
    // Includes current admission, immutable staging and post-start admission;
    // no observation request/deadline exists during preparation.
    const timer = setTimeout(() => operation.abort.abort(new EnvironmentClockError("clock_preparation_timeout")), 10000);
    let session: WindowsPreparedClockSession | undefined;
    try {
      await this.discardPrepared(); this.check(operation);
      const context = await admissionWait(capturePrivateClockRuntimeContext(this.access()), operation.abort.signal);
      operation.context = context; this.check(operation); const owner = this.remember(context);
      const store = new EnvironmentPackageInstallationStore({ userDataPath: this.input.userDataPath,
        now: () => this.input.now?.() ?? new Date(), authorize: async () => {
          this.check(operation);
          await admissionWait(capturePrivateInstallContext(this.access(), context), operation.abort.signal);
          this.check(operation);
        }, stopAndFence: (who, packageId) => {
          this.check(operation);
          // This preparation owns host exclusion and has discarded its old
          // session. Fence the SAME supervisor without calling host Stop,
          // which would cancel and await this preparation itself.
          return this.supervisor.acquireMutationFence(who, packageId);
        } });
      await admissionWait(store.renewReviewedSelection(owner, {
        ...structuredClone(predecessorReview), schema: "casimirbot.environment_package_review.v1", privateOnly: true,
      }, this.review), operation.abort.signal); this.check(operation);
      const entry = await admissionWait(store.resolveNativeEntry(owner, this.review), operation.abort.signal); this.check(operation);
      const staging = new EnvironmentClockNativeStaging({ userDataPath: this.input.userDataPath, owner, review: this.review,
        runtimePath: this.input.runtime.executable, runtimeSha256: this.input.runtime.sha256, now: () => this.input.now?.() ?? new Date() });
      const leaseRoot = staging.prepare(entry.entryPath); this.check(operation);
      session = await WindowsPreparedClockSession.prepare({ helperPath: helper.path, helperSha256: helper.sha256,
        runtimeSha256: this.input.runtime.sha256, entrySha256: this.review.files[this.review.entryPoint],
        entryPath: entry.entryPath, leaseRoot }, operation.abort.signal);
      this.check(operation);
      await admissionWait(capturePrivateClockRuntimeContext(this.access(), context), operation.abort.signal); this.check(operation);
      if (session.status().phase !== "ready") fail("clock_preparation_expired");
      this.prepared = { context, ...entry, session, abort: operation.abort };
      return { ready: true, installationRef: entry.installation.installationRef };
    } catch (reason) {
      if (session) { try { await session.stop(); } catch { this.cleanupUnconfirmed = true; } }
      if (this.cleanupUnconfirmed || (reason instanceof EnvironmentClockError && reason.code === "clock_stop_unconfirmed")) {
        this.cleanupUnconfirmed = true; return fail("clock_stop_unconfirmed");
      }
      if (reason instanceof EnvironmentClockError) throw reason;
      return fail("clock_admission_or_execution_failed");
    } finally {
      clearTimeout(timer); if (this.active === operation) this.active = undefined;
      if (this.pendingPreparation === done) this.pendingPreparation = undefined; finish();
    }
  }
  private async perform(value: unknown, historical: boolean): Promise<ClockObservationReceipt | ClockObservationHistory | ClockObservationDiscovery> {
    this.available();
    const held = historical ? undefined : this.prepared;
    if (!historical && this.input.preparedHelper && (!held || held.session.status().phase !== "ready")) return fail("clock_preparation_required");
    const operation: Operation = { epoch: this.epoch, abort: new AbortController(), prepared: held }; this.active = operation;
    const timer = setTimeout(() => operation.abort.abort(new EnvironmentClockError("clock_deadline_expired")), 5000);
    try {
      operation.context = await admissionWait(capturePrivateClockRuntimeContext(this.access(), held?.context), operation.abort.signal);
      clearTimeout(timer); this.check(operation);
      const owner = this.remember(operation.context);
      return historical ? value === undefined ? await this.supervisor.discoverObservation(owner)
        : await this.supervisor.recoverObservation(owner, value) : await this.supervisor.observe(owner, value);
    } catch (error) {
      if (error instanceof EnvironmentClockError) throw error;
      return fail("clock_admission_or_execution_failed");
    } finally {
      clearTimeout(timer);
      try { if (held) await this.discardPrepared(held); }
      finally { if (this.active === operation) this.active = undefined; }
    }
  }
  observe(value: unknown): Promise<ClockObservationReceipt> { return this.perform(value, false) as Promise<ClockObservationReceipt>; }
  recoverObservation(value?: unknown): Promise<ClockObservationHistory | ClockObservationDiscovery> {
    return this.perform(value, true) as Promise<ClockObservationHistory | ClockObservationDiscovery>;
  }

  /** Safety operation: no fresh account/policy read, including after sign-out. */
  stop(): Promise<void> {
    return this.stopping ??= (async () => {
      this.epoch++; this.active?.abort.abort(new EnvironmentClockError("clock_stopped"));
      const stopped = await Promise.allSettled([this.pendingPreparation, this.discardPrepared(),
        ...[...this.owners.values()].map(owner => this.supervisor.stop(owner))]);
      if (this.cleanupUnconfirmed || stopped.some(result => result.status === "rejected")) {
        this.cleanupUnconfirmed = true; fail("clock_stop_unconfirmed");
      }
    })().finally(() => { this.stopping = undefined; });
  }
  close(): Promise<void> {
    if (this.closed) return Promise.resolve();
    return this.closing ??= (async () => {
      await this.stop(); this.closed = true; liveHosts.delete(this.registryKey);
    })().catch(error => { this.closing = undefined; throw error; });
  }
  status(): { admissionPending: boolean; running: boolean; fenced: boolean; pid?: number; preparing: boolean; ready: boolean } {
    const states = [...this.owners.values()].map(owner => this.supervisor.status(owner));
    return { admissionPending: Boolean(this.active && !this.active.context),
      running: states.some(state => state.running), fenced: Boolean(this.mutation || this.cleanupUnconfirmed) || states.some(state => state.fenced),
      preparing: Boolean(this.pendingPreparation), ready: this.prepared?.session.status().phase === "ready",
      pid: states.find(state => state.pid !== undefined)?.pid ?? this.prepared?.session.status().pid };
  }
}
