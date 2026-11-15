/** Performance only: this lease cannot read, publish, pair, or grant an action.
 * A stalled renderer loses the exemption without renewing any server lease. */
export class FriendPublisherTiming {
  private timer: ReturnType<typeof setTimeout> | null = null;
  constructor(private readonly reconcile: () => void) {}

  get active() { return this.timer !== null; }

  update(active: boolean) {
    if (this.timer) clearTimeout(this.timer);
    this.timer = active ? setTimeout(() => this.update(false), 45_000) : null;
    this.timer?.unref?.();
    this.reconcile();
  }

  shouldThrottle(cloudNeedsThrottle: boolean) {
    return cloudNeedsThrottle && !this.active;
  }
}
