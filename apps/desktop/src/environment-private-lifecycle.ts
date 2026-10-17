import { PrivateDesktopOwnerError } from "./environment-private-desktop-owner";

type Owner<S> = { stop: (session: S) => Promise<void>; close: () => Promise<void> };
type Failure = "private_environment_stop_unconfirmed" | "private_environment_quit_cleanup_unconfirmed";

/** Native event adapter. Revocation carries no grant/account policy; actual
 * admission remains in the host. Quit proceeds only after Close settles, with
 * failed cleanup explicitly retained instead of being reported as clean. */
export class PrivateEnvironmentLifecycle<S> {
  private quitState: "idle" | "waiting" | "clean" | "unconfirmed" = "idle";
  private stopFailure = false;
  constructor(private readonly input: {
    owner: () => Owner<S> | undefined;
    finalizeQuit?: () => Promise<void>;
    beginQuit: () => void;
    resumeQuit: () => void;
    recordFailure: (code: Failure) => void;
  }) {}
  async invalidate(session: S): Promise<{ stopped: boolean; error?: string }> {
    try { await this.input.owner()?.stop(session); return { stopped: true }; }
    catch (error) {
      if (error instanceof PrivateDesktopOwnerError && error.code === "private_environment_session_mismatch")
        return { stopped: false, error: "private_environment_session_mismatch" };
      this.stopFailure = true;
      this.record("private_environment_stop_unconfirmed");
      return { stopped: false, error: "private_environment_stop_unconfirmed" };
    }
  }
  private record(code: Failure): void {
    // Logging failure cannot erase the in-memory failure or strand quit forever.
    try { this.input.recordFailure(code); } catch { /* State still retains failure. */ }
  }
  /** Returns true only on the resumed quit, after native cleanup settled. */
  beforeQuit(event: { preventDefault: () => void }): boolean {
    if (this.quitState === "clean" || this.quitState === "unconfirmed") return true;
    event.preventDefault();
    if (this.quitState === "waiting") return false;
    this.quitState = "waiting";
    this.input.beginQuit();
    void this.finishQuit();
    return false;
  }
  private async finishQuit(): Promise<void> {
    try { await this.input.owner()?.close(); this.quitState = "clean"; }
    catch { this.quitState = "unconfirmed"; this.record("private_environment_quit_cleanup_unconfirmed"); }
    try { await this.input.finalizeQuit?.(); }
    catch { this.quitState = "unconfirmed"; this.record("private_environment_quit_cleanup_unconfirmed"); }
    this.input.resumeQuit();
  }
  status() { return { quit: this.quitState, stopFailure: this.stopFailure }; }
}
