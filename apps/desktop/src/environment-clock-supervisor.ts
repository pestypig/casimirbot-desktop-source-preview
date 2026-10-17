import path from "node:path";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import {
  HELIX_SYSTEM_CLOCK_READ_CAPABILITY, helixEnvironmentConnectorProbeRequestSchema,
  helixEnvironmentConnectorProbeResultSchema,
  type HelixEnvironmentConnectorProbeRequest, type HelixEnvironmentConnectorProbeResult,
} from "../../../shared/helix-environment-connector";
import { packageHash, validateReviewedPackage, type ReviewedEnvironmentPackage } from "./environment-package-archive";
import type { EnvironmentPackageInstallation, EnvironmentPackageOwner } from "./environment-package-installation";
import type { ClockObservationDiscovery, ClockObservationHistory, ClockObservationTicket, EnvironmentClockObservationJournal } from "./environment-clock-observation-journal";

export class EnvironmentClockError extends Error {
  constructor(readonly code: string) { super(code); this.name = "EnvironmentClockError"; }
}
const fail = (code: string): never => { throw new EnvironmentClockError(code); };

/** Trusted native dependency only; never renderer-supplied configuration. */
export type EnvironmentClockProcessRunner = {
  run(input: { entryPath: string; input: Buffer; signal: AbortSignal;
    onSpawn: (pid: number) => void; beforeExecute: () => Promise<void> }): Promise<Buffer>;
};
type Entry = { entryPath: string; installation: EnvironmentPackageInstallation };
type Active = { abort: AbortController; done: Promise<void>; executionRef: string; pid?: number };
type Slot = { epoch: number; fence?: symbol; active?: Active; recoveryRequired?: boolean };
const abortCode = (signal: AbortSignal) => signal.reason instanceof EnvironmentClockError ? signal.reason.code : "clock_stopped";
const identity = (owner: EnvironmentPackageOwner) => {
  if (!owner.profileId || !owner.deviceId) fail("clock_owner_invalid");
  return packageHash(JSON.stringify([owner.profileId, owner.deviceId]));
};
const abortable = <T>(promise: Promise<T>, signal: AbortSignal): Promise<T> => new Promise((resolve, reject) => {
  const abort = () => reject(new EnvironmentClockError(abortCode(signal)));
  if (signal.aborted) { promise.catch(() => {}); abort(); return; }
  signal.addEventListener("abort", abort, { once: true });
  promise.then(resolve, reject).finally(() => signal.removeEventListener("abort", abort));
});

/** Private, trusted clock only. Process supervision is not an OS sandbox.
 * Native main must provide its own fixed executable, reviewed tuple, installed
 * entry resolver and authenticated current policy. Never expose these options
 * as renderer configuration or forward a service/provider environment. */
export class EnvironmentClockSupervisor {
  private readonly slots = new Map<string, Slot>();
  private readonly review: ReviewedEnvironmentPackage;
  constructor(private readonly input: {
    executable: string;
    electronRunAsNode?: boolean;
    processRunner?: EnvironmentClockProcessRunner;
    observationJournal?: EnvironmentClockObservationJournal;
    review: ReviewedEnvironmentPackage;
    resolveEntry: (owner: EnvironmentPackageOwner, review: ReviewedEnvironmentPackage) => Promise<Entry>;
    authorize: (owner: EnvironmentPackageOwner, phase: "execute" | "accept", installation: EnvironmentPackageInstallation,
      request: HelixEnvironmentConnectorProbeRequest) => Promise<void>;
    now?: () => Date;
  }) {
    this.review = structuredClone(input.review);
    if (!path.isAbsolute(input.executable) || this.review.packageId !== "com.casimirbot.system.clock") fail("clock_configuration_invalid");
  }
  private slot(owner: EnvironmentPackageOwner): Slot {
    const key = identity(owner);
    let slot = this.slots.get(key);
    if (!slot) { slot = { epoch: 0 }; this.slots.set(key, slot); }
    return slot;
  }
  private current(slot: Slot, epoch: number, request: HelixEnvironmentConnectorProbeRequest): void {
    if (slot.fence || slot.epoch !== epoch || slot.active?.abort.signal.aborted) fail("clock_stopped");
    const now = this.input.now?.() ?? new Date();
    validateReviewedPackage(this.review, now);
    if (now.getTime() >= Date.parse(request.deadline_at)) fail("clock_deadline_expired");
  }
  status(owner: EnvironmentPackageOwner): { running: boolean; fenced: boolean; epoch: number; executionRef?: string; pid?: number } {
    const slot = this.slot(owner);
    return { running: Boolean(slot.active), fenced: Boolean(slot.fence), epoch: slot.epoch,
      executionRef: slot.active?.executionRef, pid: slot.active?.pid };
  }

  async acquireMutationFence(owner: EnvironmentPackageOwner, packageId: string): Promise<() => void> {
    if (packageId !== this.review.packageId) fail("clock_package_mismatch");
    const slot = this.slot(owner);
    if (slot.fence) fail("clock_fenced");
    const token = Symbol("mutation"); slot.fence = token; slot.epoch++;
    slot.active?.abort.abort();
    if (slot.active) {
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        await Promise.race([slot.active.done, new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new EnvironmentClockError("clock_stop_unconfirmed")), 3000);
        })]);
      } finally { if (timer) clearTimeout(timer); }
      // Failure deliberately retains the fence: no update/start may assume exit.
    }
    if (slot.recoveryRequired) fail("clock_stop_unconfirmed");
    let released = false;
    return () => { if (!released && slot.fence === token) { released = true; slot.fence = undefined; } };
  }

  /** Stop needs no positive policy/eligibility; it invalidates pending evidence. */
  async stop(owner: EnvironmentPackageOwner): Promise<void> {
    const slot = this.slot(owner);
    if (slot.fence) {
      slot.epoch++; slot.active?.abort.abort();
      if (slot.active) {
        let timer: ReturnType<typeof setTimeout> | undefined;
        try { await Promise.race([slot.active.done, new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new EnvironmentClockError("clock_stop_unconfirmed")), 3000);
        })]); } finally { if (timer) clearTimeout(timer); }
      }
      if (slot.recoveryRequired) fail("clock_stop_unconfirmed");
      return; // Never release an installation's still-held fence.
    }
    const release = await this.acquireMutationFence(owner, this.review.packageId);
    release();
  }

  private request(value: unknown): HelixEnvironmentConnectorProbeRequest {
    const parsed = helixEnvironmentConnectorProbeRequestSchema.safeParse(value);
    if (!parsed.success) fail("clock_request_invalid");
    const request = structuredClone(parsed.data!);
    if (request.capability_id !== HELIX_SYSTEM_CLOCK_READ_CAPABILITY || request.capability_version !== 1 ||
        request.arguments.clock !== "monotonic" || Object.keys(request.arguments).length !== 1 ||
        request.constraints.max_duration_ms > 5000 ||
        Date.parse(request.created_at) > Date.parse(request.deadline_at)) fail("clock_request_invalid");
    if (Buffer.byteLength(JSON.stringify(request)) > 64 * 1024) fail("clock_request_invalid");
    return request;
  }
  private checkedEntry(owner: EnvironmentPackageOwner, entry: Entry): Entry {
    if (!path.isAbsolute(entry.entryPath) || entry.installation.profileId !== owner.profileId ||
        entry.installation.deviceId !== owner.deviceId || entry.installation.packageId !== this.review.packageId ||
        entry.installation.version !== this.review.version || entry.installation.artifactSha256 !== this.review.archiveSha256 ||
        entry.installation.policyRevision !== this.review.policyRevision || entry.installation.status !== "installed_stopped") fail("clock_installation_mismatch");
    return structuredClone(entry);
  }

  /** Explicit historical retrieval; never executes a process or projects history
   * as a fresh observation. Current admission still governs access to history. */
  async recoverObservation(owner: EnvironmentPackageOwner, value: unknown): Promise<ClockObservationHistory> {
    owner = { ...owner };
    const request = this.request(value), journal = this.input.observationJournal;
    if (!journal) return fail("clock_journal_not_configured");
    const slot = this.slot(owner), epoch = slot.epoch;
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(new EnvironmentClockError("clock_deadline_expired")), 5000);
    const current = () => {
      validateReviewedPackage(this.review, this.input.now?.() ?? new Date());
      if (slot.fence || slot.epoch !== epoch) fail("clock_fenced");
    };
    try {
      current();
      const entry = this.checkedEntry(owner, await abortable(this.input.resolveEntry(owner, structuredClone(this.review)), abort.signal));
      await abortable(this.input.authorize(owner, "accept", entry.installation, request), abort.signal);
      current();
      const history = journal.lookup({ owner, installation: entry.installation, request });
      current(); return history;
    } catch (error) {
      if (error instanceof EnvironmentClockError) throw error;
      return fail("clock_admission_or_execution_failed");
    } finally { clearTimeout(timer); }
  }

  async discoverObservation(owner: EnvironmentPackageOwner): Promise<ClockObservationDiscovery> {
    owner = { ...owner };
    const journal = this.input.observationJournal;
    if (!journal) return fail("clock_journal_not_configured");
    const slot = this.slot(owner), epoch = slot.epoch, abort = new AbortController();
    const timer = setTimeout(() => abort.abort(new EnvironmentClockError("clock_deadline_expired")), 5000);
    const current = () => {
      validateReviewedPackage(this.review, this.input.now?.() ?? new Date());
      if (slot.fence || slot.epoch !== epoch || abort.signal.aborted) fail("clock_fenced");
    };
    try {
      current();
      const entry = this.checkedEntry(owner, await abortable(this.input.resolveEntry(owner, structuredClone(this.review)), abort.signal));
      current();
      const found = journal.latestRequest({ owner, installation: entry.installation });
      if (!found.request) return { state: "empty", fresh: false, legacyRecords: found.legacyRecords };
      const request = this.request(found.request);
      await abortable(this.input.authorize(owner, "accept", entry.installation, request), abort.signal);
      current();
      const history = journal.lookup({ owner, installation: entry.installation, request });
      current();
      return { state: "latest", fresh: false, legacyRecords: found.legacyRecords, request, history };
    } catch (error) {
      if (error instanceof EnvironmentClockError) throw error;
      return fail("clock_admission_or_execution_failed");
    } finally { clearTimeout(timer); }
  }

  async observe(owner: EnvironmentPackageOwner, value: unknown): Promise<{
    executionRef: string; epoch: number; installationRef: string; result: HelixEnvironmentConnectorProbeResult;
  }> {
    owner = { ...owner };
    const request = this.request(value), bytes = Buffer.from(JSON.stringify(request));
    const slot = this.slot(owner);
    if (slot.fence) fail("clock_fenced");
    if (slot.active) fail("clock_busy");
    const epoch = slot.epoch, executionRef = `environment_execution:${randomUUID()}`;
    let finish!: () => void;
    const active: Active = { abort: new AbortController(), done: new Promise(resolve => { finish = resolve; }), executionRef };
    slot.active = active;
    const started = Date.now();
    const deadline = Math.min(request.constraints.max_duration_ms, Date.parse(request.deadline_at) - (this.input.now?.() ?? new Date()).getTime());
    const timer = setTimeout(() => active.abort.abort(new EnvironmentClockError("clock_deadline_expired")), Math.max(1, deadline));
    let ticket: ClockObservationTicket | undefined;
    try {
      this.current(slot, epoch, request);
      const entry = this.checkedEntry(owner, await abortable(this.input.resolveEntry(owner, structuredClone(this.review)), active.abort.signal));
      await abortable(this.input.authorize(owner, "execute", entry.installation, request), active.abort.signal);
      this.current(slot, epoch, request);
      ticket = this.input.observationJournal?.begin({ owner, installation: entry.installation, request }, executionRef, epoch);
      const result = await this.run(entry.entryPath, bytes, active, async () => {
        this.current(slot, epoch, request);
        await abortable(this.input.authorize(owner, "execute", entry.installation, request), active.abort.signal);
        this.current(slot, epoch, request);
      });
      this.current(slot, epoch, request);
      if (result.probe_request_id !== request.probe_request_id || result.capability_id !== request.capability_id ||
          result.capability_version !== request.capability_version || result.outcome !== "succeeded" ||
          !Number.isSafeInteger(result.result.uptime_ms) || Number(result.result.uptime_ms) < 0) fail("clock_result_mismatch");
      await abortable(this.input.authorize(owner, "accept", entry.installation, request), active.abort.signal);
      this.current(slot, epoch, request);
      if (Date.now() - started >= deadline) fail("clock_deadline_expired");
      if (ticket) this.input.observationJournal!.commit(ticket, result);
      this.current(slot, epoch, request);
      if (Date.now() - started >= deadline) fail("clock_deadline_expired");
      return { executionRef, epoch, installationRef: entry.installation.installationRef, result };
    } catch (error) {
      if (error instanceof EnvironmentClockError && error.code === "clock_stop_unconfirmed") {
        slot.recoveryRequired = true;
        slot.fence ??= Symbol("runtime_cleanup_unconfirmed"); slot.epoch++;
      }
      if (error instanceof EnvironmentClockError) throw error;
      return fail("clock_admission_or_execution_failed");
    } finally {
      if (ticket) this.input.observationJournal!.abandon(ticket);
      clearTimeout(timer); if (slot.active === active) slot.active = undefined; finish();
    }
  }

  private async run(entryPath: string, input: Buffer, active: Active, beforeExecute: () => Promise<void>): Promise<HelixEnvironmentConnectorProbeResult> {
    if (this.input.processRunner) {
      const output = await this.input.processRunner.run({ entryPath, input, signal: active.abort.signal,
        onSpawn: pid => { active.pid = pid; }, beforeExecute });
      try { return helixEnvironmentConnectorProbeResultSchema.parse(JSON.parse(output.toString("utf8"))); }
      catch { return fail("clock_result_invalid"); }
    }
    return new Promise((resolve, reject) => {
      if (active.abort.signal.aborted) { reject(new EnvironmentClockError("clock_stopped")); return; }
      const env: NodeJS.ProcessEnv = {};
      if (process.platform === "win32" && process.env.SystemRoot) env.SystemRoot = process.env.SystemRoot;
      if (this.input.electronRunAsNode) env.ELECTRON_RUN_AS_NODE = "1";
      const child = spawn(this.input.executable, ["--max-old-space-size=32", entryPath], {
        cwd: path.toNamespacedPath(path.dirname(entryPath)), env, shell: false, windowsHide: true,
        stdio: ["pipe", "pipe", "pipe"],
      });
      active.pid = child.pid;
      let failure: string | undefined, size = 0, stderrSize = 0;
      const chunks: Buffer[] = [];
      const cancel = (code: string) => {
        failure ??= code;
        // Only the process handle created here; no PID lookup or shell kill.
        try { child.kill("SIGKILL"); } catch { /* Retain slot until actual close. */ }
      };
      const abort = () => cancel(abortCode(active.abort.signal));
      active.abort.signal.addEventListener("abort", abort, { once: true });
      child.on("error", () => { failure ??= "clock_spawn_failed"; });
      child.stdin.on("error", () => cancel("clock_input_failed"));
      child.stdout.on("error", () => cancel("clock_output_failed"));
      child.stderr.on("error", () => cancel("clock_output_failed"));
      child.stdout.on("data", (chunk: Buffer) => {
        size += chunk.length;
        if (size > 64 * 1024) cancel("clock_output_limit");
        else chunks.push(chunk);
      });
      child.stderr.on("data", (chunk: Buffer) => {
        stderrSize += chunk.length;
        if (stderrSize > 4096) cancel("clock_output_limit");
      });
      child.on("close", (code, signal) => {
        active.abort.signal.removeEventListener("abort", abort);
        if (failure || active.abort.signal.aborted || code !== 0 || signal || stderrSize) {
          reject(new EnvironmentClockError(failure ?? (active.abort.signal.aborted ? abortCode(active.abort.signal) : "clock_process_failed"))); return;
        }
        try { resolve(helixEnvironmentConnectorProbeResultSchema.parse(JSON.parse(Buffer.concat(chunks).toString("utf8")))); }
        catch { reject(new EnvironmentClockError("clock_result_invalid")); }
      });
      child.stdin.end(input);
    });
  }
}
