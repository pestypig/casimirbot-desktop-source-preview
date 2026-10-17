/** Wait for independent native cleanup before allowing Electron to quit. */
export class DesktopQuitCoordinator {
  private state: "idle" | "waiting" | "finished" = "idle";

  constructor(private readonly input: {
    beginQuit: () => void;
    resumeQuit: () => void;
    cleanups: ReadonlyArray<{
      run: () => Promise<boolean>;
      failureCode: string;
    }>;
    recordFailure: (code: string) => void;
  }) {}

  /** Returns true only after all cleanup attempts have settled. */
  beforeQuit(event: { preventDefault: () => void }): boolean {
    if (this.state === "finished") return true;
    event.preventDefault();
    if (this.state === "waiting") return false;
    this.state = "waiting";
    this.input.beginQuit();
    void this.finish();
    return false;
  }

  private async finish(): Promise<void> {
    const outcomes = await Promise.allSettled(this.input.cleanups.map(cleanup =>
      Promise.resolve().then(() => cleanup.run())));
    outcomes.forEach((outcome, index) => {
      if (outcome.status === "fulfilled" && outcome.value) return;
      try { this.input.recordFailure(this.input.cleanups[index]!.failureCode); }
      catch { /* A journal failure must not strand quit. */ }
    });
    this.state = "finished";
    this.input.resumeQuit();
  }
}
