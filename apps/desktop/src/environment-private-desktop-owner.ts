import { AsyncLocalStorage } from "node:async_hooks";
import type { ActiveDesktopAccount } from "./active-account-session";
import type { NativePrivateEnvironmentInstaller } from "./environment-private-install";
import type { NativePrivateClockHost } from "./environment-private-clock-host";
import type { NativePrivateEnvironmentRemoval, PrivateRemovalSelection } from "./environment-private-removal";

export class PrivateDesktopOwnerError extends Error {
  constructor(readonly code: string) { super(code); }
}
const fail = (code: string): never => { throw new PrivateDesktopOwnerError(code); };
export type PrivateDesktopSessionAccess = {
  featureEnabled: () => boolean;
  readAccount: () => Promise<ActiveDesktopAccount>;
  readPolicy: () => Promise<unknown>;
  readRuntimePolicy: () => Promise<unknown>;
  selectArchive: () => Promise<string | null>;
  readRemovalAccount?: () => Promise<ActiveDesktopAccount>;
  confirmRemoval?: (selection: PrivateRemovalSelection) => Promise<boolean>;
};
type Owner = {
  installer: Pick<NativePrivateEnvironmentInstaller, "inspect" | "install"> & Partial<Pick<NativePrivateEnvironmentInstaller, "acquireMutationFence">>;
  clock?: Pick<NativePrivateClockHost, "prepare" | "observe" | "recoverObservation" | "stop" | "close">;
};
type Lease<S> = { session: S; access: PrivateDesktopSessionAccess; valid: boolean };

/** Main-process composition only. S is a trusted Electron Session, never a
 * renderer-provided identity. Existing host guards still authenticate accounts.
 * A single factory result owns BOTH installation and any configured clock. */
export class PrivateEnvironmentDesktopOwner<S extends object> {
  private readonly scope = new AsyncLocalStorage<Lease<S>>();
  private owner?: Owner;
  private removal?: NativePrivateEnvironmentRemoval;
  private active?: Lease<S>;
  private reserved?: S;
  private stopping?: Promise<void>;
  private closed = false;
  private fenced = false;
  constructor(private readonly input: {
    accessForSession: (session: S) => PrivateDesktopSessionAccess;
    createOwner: (access: PrivateDesktopSessionAccess) => Owner;
    createRemoval?: (access: PrivateDesktopSessionAccess, existingOwner: () => Owner | undefined) => NativePrivateEnvironmentRemoval;
  }) {}

  private lease(): Lease<S> {
    const lease = this.scope.getStore();
    if (!lease?.valid || this.active !== lease || this.closed || this.fenced)
      return fail("private_environment_operation_cancelled");
    return lease;
  }
  private async read<T>(operation: (access: PrivateDesktopSessionAccess) => Promise<T>): Promise<T> {
    const lease = this.lease();
    const result = await operation(lease.access);
    if (this.lease() !== lease) return fail("private_environment_operation_cancelled");
    return result;
  }
  private access(): PrivateDesktopSessionAccess {
    return {
      featureEnabled: () => {
        const lease = this.scope.getStore();
        return Boolean(lease?.valid && this.active === lease && !this.closed && !this.fenced && lease.access.featureEnabled());
      },
      readAccount: () => this.read(access => access.readAccount()),
      readPolicy: () => this.read(access => access.readPolicy()),
      readRuntimePolicy: () => this.read(access => access.readRuntimePolicy()),
      selectArchive: () => this.read(access => access.selectArchive()),
      readRemovalAccount: () => this.read(access => access.readRemovalAccount?.() ?? Promise.reject(new PrivateDesktopOwnerError("private_removal_unavailable"))),
      confirmRemoval: selection => this.read(access => access.confirmRemoval?.(selection) ?? Promise.reject(new PrivateDesktopOwnerError("private_removal_unavailable"))),
    };
  }
  private getOwner(): Owner { return this.owner ??= this.input.createOwner(this.access()); }
  private getRemoval(): NativePrivateEnvironmentRemoval {
    if (!this.input.createRemoval) return fail("private_removal_unavailable");
    return this.removal ??= this.input.createRemoval(this.access(), () => this.owner);
  }
  private async run<T>(session: S, action: () => Promise<T>, signal?: AbortSignal): Promise<T> {
    if (signal?.aborted) return fail("private_environment_operation_cancelled");
    if (this.closed) return fail("private_environment_closed");
    if (this.fenced) return fail("private_environment_cleanup_unconfirmed");
    if (this.reserved && this.reserved !== session) return fail("private_environment_session_mismatch");
    if (this.active || this.stopping) return fail("private_environment_busy");
    const lease: Lease<S> = { session, access: { ...this.input.accessForSession(session) }, valid: true };
    this.active = lease;
    // Installed only after admission. A busy/foreign request's cancellation
    // must not Stop the Home operation that already owns the runtime.
    const cancel = () => {
      if (this.active === lease && lease.valid) void this.stop(session).catch(() => {});
    };
    signal?.addEventListener("abort", cancel, { once: true });
    try {
      return await this.scope.run(lease, async () => {
        const result = await action();
        this.lease(); // Never publish a late result after Stop/Close.
        return result;
      });
    } finally { signal?.removeEventListener("abort", cancel); lease.valid = false; if (this.active === lease) this.active = undefined; }
  }
  private operate<T>(session: S, action: (owner: Owner) => Promise<T>, signal?: AbortSignal): Promise<T> {
    return this.run(session, () => action(this.getOwner()), signal);
  }
  inspectRemoval(session: S) { return this.run(session, () => this.getRemoval().inspect()); }
  removePackage(session: S) {
    return this.run(session, async () => {
      const result = await this.getRemoval().remove();
      if (result.status === "removed") this.reserved = undefined;
      return result;
    });
  }
  inspect(session: S) { return this.operate(session, owner => owner.installer.inspect()); }
  install(session: S) { return this.operate(session, owner => owner.installer.install()); }
  prepare(session: S) {
    return this.operate(session, async owner => {
      if (!owner.clock) return fail("private_runtime_not_qualified");
      this.reserved = session;
      try { return await owner.clock.prepare(); }
      catch (error) { await this.stop(session); throw error; }
    });
  }
  observe(session: S, value: unknown) {
    return this.operate(session, async owner => {
      if (!owner.clock || this.reserved !== session) return fail("private_environment_preparation_required");
      // The host owns one-shot disposal. Retain the session reservation until
      // explicit Stop; a failed cleanup cannot silently transfer ownership.
      return owner.clock.observe(value);
    });
  }
  /** Trusted main-process composition, not a renderer-provided callback. Hold
   * the same lease across preparation and dispatch so Home cannot interleave.
   * Construct the bounded request AFTER preparation; the host remains the sole
   * validator, executor and durable replay boundary. This grants no MCP access. */
  prepareAndObserve(session: S, createRequest: (prepared: Readonly<{
    ready: true; installationRef: string;
  }>) => unknown | Promise<unknown>, options: {
    signal?: AbortSignal;
    assertAuthority?: () => Promise<void>;
  } = {}) {
    return this.operate(session, async owner => {
      if (!owner.clock) return fail("private_runtime_not_qualified");
      this.reserved = session;
      try {
        await options.assertAuthority?.(); this.lease();
        const prepared = await owner.clock.prepare();
        this.lease(); // Stop/Close during preparation must prevent dispatch.
        await options.assertAuthority?.(); this.lease();
        const request = await createRequest(Object.freeze({ ...prepared }));
        this.lease();
        const receipt = await owner.clock.observe(request);
        this.lease(); await options.assertAuthority?.(); this.lease();
        // Keep the operation lease until cleanup is confirmed. A later Home
        // request must not start between publication and a broker-owned Stop.
        try { await owner.clock.stop(); }
        catch { this.fenced = true; return fail("private_environment_cleanup_unconfirmed"); }
        this.lease(); this.reserved = undefined;
        return receipt;
      } catch (error) {
        // Includes construction/validation failure after successful preparation.
        // Stop needs no renewed authority and fences uncertain native cleanup.
        await this.stop(session);
        throw error;
      }
    }, options.signal);
  }
  recoverObservation(session: S, value?: unknown) {
    return this.operate(session, owner => {
      if (!owner.clock) return fail("private_runtime_not_qualified");
      return owner.clock.recoverObservation(value);
    });
  }
  stop(session: S): Promise<void> {
    if ((this.reserved && this.reserved !== session) || (this.active && this.active.session !== session))
      return Promise.reject(new PrivateDesktopOwnerError("private_environment_session_mismatch"));
    if (this.active) this.active.valid = false;
    this.removal?.invalidate();
    return this.stopping ??= (async () => {
      try { await this.owner?.clock?.stop(); this.reserved = undefined; }
      catch { this.fenced = true; fail("private_environment_cleanup_unconfirmed"); }
    })().finally(() => { this.stopping = undefined; });
  }
  /** Trusted native shutdown only; no session or fresh positive account needed. */
  async close(): Promise<void> {
    this.closed = true;
    this.removal?.invalidate();
    if (this.active) this.active.valid = false;
    try { await this.stopping; await this.owner?.clock?.close(); }
    catch { this.fenced = true; fail("private_environment_cleanup_unconfirmed"); }
  }
}
