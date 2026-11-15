type OwnerReview = Readonly<{ request_id: string; profile_ref: string;
  installation_ref: string; executable_sha256: string; package_sha256: string;
  task_ref: string; review_revision: string; status: string;
  approval: null | Readonly<{ reviewedRevision: string; expiresAtMs: number }>;
  scopes: readonly Readonly<{ branch: string; mode?: string;
    room_ref?: string; duration_seconds?: number }>[] }>;

/** The child server's authenticated owner read is the source of truth for
 * a native managed voice call. A failed or changed read closes the caller's
 * signed HTTP connection; the domain and worker still enforce their own
 * independent media and participant authority. */
export async function watchCappedLiveOwnerReview(input: Readonly<{
  readRequests: (signal: AbortSignal) => Promise<unknown>;
  requestId: string; profileId: string; ownerSessionId: string;
  installationId: string;
  executableSha256: string; packageSha256: string; taskId: string;
  reviewedRevision: string; roomId: string; maximumSeconds: number;
  parentSignal?: AbortSignal; now?: () => number; pollMs?: number;
}>): Promise<Readonly<{ signal: AbortSignal; stop: () => void }>> {
  const now = input.now ?? Date.now;
  const pollMs = input.pollMs ?? 500;
  if (!input.requestId || !input.profileId || !input.ownerSessionId ||
      !input.installationId ||
      !input.executableSha256 || !input.packageSha256 || !input.taskId ||
      !input.reviewedRevision || !input.roomId ||
      !Number.isSafeInteger(input.maximumSeconds) ||
      input.maximumSeconds < 1 || input.maximumSeconds > 3_600 ||
      !Number.isSafeInteger(pollMs) || pollMs < 50 || pollMs > 5_000)
    throw new Error("capped_live_owner_review_invalid");
  const controller = new AbortController();
  const onParentAbort = () => controller.abort();
  input.parentSignal?.addEventListener("abort", onParentAbort, { once: true });
  if (input.parentSignal?.aborted) controller.abort();
  const current = async (admission: boolean): Promise<boolean> => {
    const deadline = setTimeout(() => controller.abort(), 2_000);
    deadline.unref?.();
    let onReadAbort: (() => void) | null = null;
    try {
      if (controller.signal.aborted) return false;
      const readSignal = controller.signal;
      const abortRead = new Promise<null>(resolve => {
        onReadAbort = () => resolve(null);
        readSignal.addEventListener("abort", onReadAbort, { once: true });
      });
      const response = await Promise.race([
        input.readRequests(readSignal), abortRead,
      ]) as { ok?: unknown; owner_session_ref?: unknown;
        requests?: unknown } | null;
      if (controller.signal.aborted || response?.ok !== true ||
          response.owner_session_ref !== input.ownerSessionId ||
          !Array.isArray(response.requests)) return false;
      const row = response.requests.find((request: unknown) =>
        Boolean(request && typeof request === "object" &&
          (request as OwnerReview).request_id === input.requestId)) as
        OwnerReview | undefined;
      if (!row || !Array.isArray(row.scopes)) return false;
      const scope = row.scopes.find(value =>
        value.branch === "discord_voice" && value.mode === "gpt_live" &&
        value.room_ref === input.roomId &&
        typeof value.duration_seconds === "number" &&
        value.duration_seconds >= input.maximumSeconds);
      return row.profile_ref === input.profileId &&
        row.installation_ref === input.installationId &&
        row.executable_sha256 === input.executableSha256 &&
        row.package_sha256 === input.packageSha256 &&
        row.task_ref === input.taskId &&
        row.review_revision === input.reviewedRevision &&
        row.status === "approved" &&
        row.approval?.reviewedRevision === input.reviewedRevision &&
        Number.isSafeInteger(row.approval.expiresAtMs) &&
        row.approval.expiresAtMs > now() &&
        (!admission || row.approval.expiresAtMs >=
          now() + input.maximumSeconds * 1_000) && Boolean(scope);
    } catch { return false; }
    finally {
      clearTimeout(deadline);
      if (onReadAbort) controller.signal.removeEventListener("abort", onReadAbort);
    }
  };
  if (!await current(true)) controller.abort();
  let checking = false;
  const timer = controller.signal.aborted ? null : setInterval(() => {
    if (checking || controller.signal.aborted) return;
    checking = true;
    void current(false).then(valid => {
      if (!valid) controller.abort();
    }).catch(() => controller.abort()).finally(() => { checking = false; });
  }, pollMs);
  timer?.unref?.();
  const clearWatch = () => {
    if (timer) clearInterval(timer);
    input.parentSignal?.removeEventListener("abort", onParentAbort);
  };
  const stop = () => {
    clearWatch();
    controller.abort();
  };
  if (controller.signal.aborted) clearWatch();
  else controller.signal.addEventListener("abort", clearWatch, { once: true });
  return { signal: controller.signal, stop };
}
