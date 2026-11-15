import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { readdirSync, statSync } from "node:fs";
import path from "node:path";
import { StringDecoder } from "node:string_decoder";
import { projectCodexConversationMirror, type CodexMirrorTurn } from
  "../../../shared/helix-codex-conversation-mirror";

const MAX_PROTOCOL_LINE = 8_000_000;
const REQUEST_TIMEOUT_MS = 12_000;
type Pending = { resolve(value: unknown): void; reject(error: Error): void; timer: NodeJS.Timeout;
  method: string };

/** Only local reader/transport interruptions may retain a previously verified
 * frame, and the caller must still revalidate the exact owner grant. */
export const isRetryableCodexMirrorReadFailure = (code: string): boolean =>
  code === "codex_mirror_transport_closed" ||
  code === "codex_mirror_transport_error" ||
  code === "codex_mirror_request_timeout" ||
  code === "codex_mirror_previous_transport_not_closed" ||
  code === "codex_mirror_start_cancelled" ||
  code === "codex_mirror_turns_list_rejected" ||
  code === "codex_mirror_reader_or_transport_error";

const rejectedRequestCode = (method: string): string => method === "thread/turns/list"
  ? "codex_mirror_turns_list_rejected" : method === "thread/items/list"
    ? "codex_mirror_items_list_rejected" : method === "initialize"
      ? "codex_mirror_initialize_rejected" : "codex_mirror_rpc_rejected";

/** Pairing stores a provider-qualified task reference; app-server takes the
 * bare Codex thread UUID. Reject other providers and malformed references. */
export function codexThreadIdFromPairedTaskRef(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const match = /^(?:codex-task:|codex-thread:(?:local:)?|codex:thread:|codex:\/\/threads\/)([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.exec(value);
  return match?.[1] ?? null;
}

/** Validate the server-resolved owner grant before asking the local Codex
 * app-server for any transcript. Codes expose only the failing field. */
export function codexMirrorTaskFromOwnerGrant(value: unknown, bindingId: string): string {
  const grant = value && typeof value === "object" ? value as Record<string, unknown> : null;
  if (grant?.schema !== "helix.codex_mirror_target.v1")
    throw new Error("codex_mirror_target_schema_invalid");
  if (grant.binding_id !== bindingId) throw new Error("codex_mirror_target_binding_mismatch");
  if (grant.room_visible !== false) throw new Error("codex_mirror_target_scope_invalid");
  // The authenticated binding store records client_continuation_ref as a bare
  // UUID. Only this owner-resolved grant may use that representation; callers
  // cannot select a thread ID directly from the renderer.
  const taskId = codexThreadIdFromPairedTaskRef(grant.task_id) ??
    (typeof grant.task_id === "string" &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(grant.task_id)
      ? grant.task_id : null);
  if (!taskId) throw new Error("codex_mirror_target_task_invalid");
  return taskId;
}

/** Locate the user's installed Codex Desktop binary without bundling Codex. */
export function findInstalledCodexDesktopBinary(localAppData = process.env.LOCALAPPDATA): string | null {
  if (!localAppData) return null;
  const binRoot = path.join(localAppData, "OpenAI", "Codex", "bin");
  try {
    const candidates = readdirSync(binRoot, { withFileTypes: true })
      .filter(entry => entry.isDirectory())
      .map(entry => path.join(binRoot, entry.name, "codex.exe"))
      .filter(file => { try { return statSync(file).isFile(); } catch { return false; } })
      .sort((left, right) => statSync(right).mtimeMs - statSync(left).mtimeMs);
    return candidates[0] ?? null;
  } catch { return null; }
}

/** Local read-only adapter. It only reads stored user-visible items
 * from an existing Codex task. It never starts, resumes, steers or writes a turn. */
export class CodexConversationReader {
  private child: ChildProcessWithoutNullStreams | null = null;
  private pending = new Map<number, Pending>();
  private nextId = 0;
  private buffer = "";
  private decoder = new StringDecoder("utf8");
  private starting: Promise<void> | null = null;
  private closing: Promise<boolean> | null = null;
  private lifecycleEpoch = 0;
  private latestUpdatesCache: { key: string; status: CodexMirrorTurn["status"];
    checkedAt: number; updates: string[] } | null = null;

  constructor(private readonly executable: string) {}

  private fail(error: Error) {
    const child = this.child;
    this.child = null;
    this.starting = null;
    this.buffer = "";
    this.decoder = new StringDecoder("utf8");
    for (const [id, request] of this.pending) {
      clearTimeout(request.timer);
      request.reject(error);
      this.pending.delete(id);
    }
    child?.kill();
  }

  private onData(chunk: Buffer) {
    this.buffer += this.decoder.write(chunk);
    if (this.buffer.length > MAX_PROTOCOL_LINE) {
      this.fail(new Error("codex_mirror_response_too_large"));
      return;
    }
    for (;;) {
      const end = this.buffer.indexOf("\n");
      if (end < 0) break;
      const line = this.buffer.slice(0, end).trim();
      this.buffer = this.buffer.slice(end + 1);
      if (!line) continue;
      let message: { id?: unknown; result?: unknown; error?: { message?: string } };
      try { message = JSON.parse(line); }
      catch { this.fail(new Error("codex_mirror_protocol_invalid")); return; }
      if (typeof message.id !== "number") continue;
      const request = this.pending.get(message.id);
      if (!request) continue;
      this.pending.delete(message.id);
      clearTimeout(request.timer);
      // App-server error messages can contain local paths or internal data.
      // Keep the failing method for diagnostics, never forward its raw text.
      if (message.error) request.reject(new Error(rejectedRequestCode(request.method)));
      else request.resolve(message.result);
    }
  }

  private request(method: string, params: object): Promise<unknown> {
    const child = this.child;
    if (!child || child.killed) return Promise.reject(new Error("codex_mirror_transport_closed"));
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error("codex_mirror_request_timeout"));
        this.fail(new Error("codex_mirror_request_timeout"));
      }, REQUEST_TIMEOUT_MS);
      this.pending.set(id, { resolve, reject, timer, method });
      try {
        child.stdin.write(`${JSON.stringify({ method, params, id })}\n`, error => {
          if (error && this.child === child)
            this.fail(new Error("codex_mirror_transport_error"));
        });
      } catch {
        if (this.child === child) this.fail(new Error("codex_mirror_transport_error"));
      }
    });
  }

  async start() {
    if (this.starting) return this.starting;
    const epoch = this.lifecycleEpoch;
    const attempt = (async () => {
      // A stopped app-server can still hold its local runtime until its
      // process exit. Do not overlap it with a replacement reader.
      if (this.closing) {
        const closed = await this.closing;
        this.closing = null;
        if (!closed) throw new Error("codex_mirror_previous_transport_not_closed");
      }
      if (epoch !== this.lifecycleEpoch) throw new Error("codex_mirror_start_cancelled");
      const child = spawn(this.executable, ["app-server", "--listen", "stdio://"], {
        stdio: ["pipe", "pipe", "pipe"], windowsHide: true,
      });
      this.child = child;
      child.stdout.on("data", chunk => this.onData(chunk));
      child.stdin.on("error", () => {
        if (this.child === child) this.fail(new Error("codex_mirror_transport_error"));
      });
      child.stderr.resume(); // Never forward provider diagnostics or credentials to the UI.
      child.on("error", () => {
        if (this.child === child) this.fail(new Error("codex_mirror_transport_error"));
      });
      child.on("exit", () => {
        if (this.child === child) this.fail(new Error("codex_mirror_transport_closed"));
      });
      await this.request("initialize", { clientInfo: {
        name: "casimirbot_mirror_dev", title: "CasimirBot local mirror", version: "0.1.0",
      }, capabilities: { experimentalApi: true } });
      child.stdin.write(`${JSON.stringify({ method: "initialized", params: {} })}\n`);
    })();
    const guarded = attempt.catch(error => {
      if (this.starting === guarded) this.starting = null;
      throw error;
    });
    this.starting = guarded;
    return guarded;
  }

  async readLastThree(taskId: string): Promise<CodexMirrorTurn[]> {
    return this.readRecent(taskId, 3);
  }

  async readRecent(taskId: string, visibleLimit = 50, latestUpdatePages = 12): Promise<CodexMirrorTurn[]> {
    if (!/^[0-9a-f-]{32,64}$/i.test(taskId)) throw new Error("codex_mirror_task_id_invalid");
    const boundedLimit = Math.max(1, Math.min(50, Math.floor(visibleLimit)));
    await this.start();
    const turns: unknown[] = [];
    const seenCursors = new Set<string>();
    let cursor: string | null = null;
    // A page may contain internal continuation turns without visible messages.
    // Page until the requested visible count appears, with a fixed 160-turn
    // ceiling. Summary view and eight-turn pages bound each protocol line.
    for (let page = 0; page < 20; page++) {
      const response = await this.request("thread/turns/list", {
        threadId: taskId, limit: 8, sortDirection: "desc", itemsView: "summary",
        ...(cursor ? { cursor } : {}),
      }) as { data?: unknown; nextCursor?: unknown } | null;
      if (!Array.isArray(response?.data)) throw new Error("codex_mirror_protocol_invalid");
      // Codex Desktop can expose an active turn with an empty summary while
      // its user-visible commentary is already available in the item feed.
      // Read only that newest turn's bounded visible items so the Float can
      // show live progress without taking the task's writer or reading files.
      if (page === 0 && response.data.length) {
        const [newest, ...older] = response.data;
        turns.push(await this.withCurrentTurnVisibleItem(taskId, newest), ...older);
      } else turns.push(...response.data);
      const visible = projectCodexConversationMirror(turns, boundedLimit);
      if (visible.length === boundedLimit || response.nextCursor == null)
        return this.withLatestVisibleUpdates(taskId, visible, latestUpdatePages);
      if (typeof response.nextCursor !== "string" || !response.nextCursor ||
        seenCursors.has(response.nextCursor)) throw new Error("codex_mirror_protocol_invalid");
      seenCursors.add(response.nextCursor);
      cursor = response.nextCursor;
    }
    return this.withLatestVisibleUpdates(taskId, projectCodexConversationMirror(turns, boundedLimit), latestUpdatePages);
  }

  private async withCurrentTurnVisibleItem(taskId: string, candidate: unknown): Promise<unknown> {
    if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) return candidate;
    const turn = candidate as { id?: unknown; status?: unknown; items?: unknown };
    if (turn.status === "completed" || !Array.isArray(turn.items) || turn.items.length ||
      typeof turn.id !== "string" || !turn.id || turn.id.length > 160) return candidate;
    try {
      let cursor: string | null = null;
      const seen = new Set<string>();
      for (let page = 0; page < 3; page++) {
        const response = await this.request("thread/items/list", {
          threadId: taskId, turnId: turn.id, limit: 16, sortDirection: "desc",
          ...(cursor ? { cursor } : {}),
        }) as { data?: unknown; nextCursor?: unknown } | null;
        if (!Array.isArray(response?.data)) break;
        const visible = response.data.map(entry => entry && typeof entry === "object" &&
          !Array.isArray(entry) ? (entry as { item?: unknown }).item : null)
          .find(item => item && typeof item === "object" && !Array.isArray(item) &&
            (item as { type?: unknown }).type === "agentMessage" &&
            ((item as { phase?: unknown }).phase === "commentary" ||
              (item as { phase?: unknown }).phase === "final_answer") &&
            typeof (item as { text?: unknown }).text === "string" &&
            !!(item as { text: string }).text.trim());
        if (visible) return { ...turn, items: [visible] };
        if (typeof response.nextCursor !== "string" || !response.nextCursor ||
          seen.has(response.nextCursor)) break;
        seen.add(response.nextCursor);
        cursor = response.nextCursor;
      }
    } catch {
      // The experimental item feed can be unavailable for a stored task.
      // Keep the summary result rather than exposing transport diagnostics.
    }
    return candidate;
  }

  private async withLatestVisibleUpdates(taskId: string, turns: CodexMirrorTurn[], pageLimit: number): Promise<CodexMirrorTurn[]> {
    const latest = turns.at(-1);
    if (!latest) return turns;
    // A one-page activity read must not replace the deeper main-pane cache.
    const key = `${taskId}:${latest.id}:${pageLimit}`;
    const cache = this.latestUpdatesCache;
    if (cache?.key === key && (cache.status === "completed" && latest.status === "completed" ||
      Date.now() - cache.checkedAt < 5_000))
      return cache.updates.length ? [...turns.slice(0, -1), { ...latest, updates: cache.updates }] : turns;
    const updates: Array<{ at: number; text: string }> = [];
    const cursors = new Set<string>();
    let cursor: string | null = null;
    try {
      // Items are paged so the trusted process need not load an entire turn's
      // command and tool payloads. Only visible agent commentary is projected.
      for (let page = 0; page < Math.max(0, Math.min(12, pageLimit)); page++) {
        const response = await this.request("thread/items/list", {
          threadId: taskId, turnId: latest.id, limit: 16, sortDirection: "desc",
          ...(cursor ? { cursor } : {}),
        }) as { data?: unknown; nextCursor?: unknown } | null;
        if (!Array.isArray(response?.data)) break;
        for (const entry of response.data) {
          if (!entry || typeof entry !== "object") continue;
          const row = entry as { item?: unknown; startedAtMs?: unknown };
          if (!row.item || typeof row.item !== "object") continue;
          const item = row.item as { type?: unknown; phase?: unknown; text?: unknown };
          if (item.type !== "agentMessage" || item.phase !== "commentary" ||
            typeof item.text !== "string" || !item.text.trim()) continue;
          updates.push({ at: typeof row.startedAtMs === "number" ? row.startedAtMs : updates.length,
            text: item.text.slice(0, 1_200) });
        }
        // This endpoint returns newest items first; once enough visible
        // messages are found, older pages cannot change the displayed tail.
        if (updates.length >= 13) break;
        if (response.nextCursor == null) break;
        if (typeof response.nextCursor !== "string" || !response.nextCursor ||
          cursors.has(response.nextCursor)) break;
        cursors.add(response.nextCursor);
        cursor = response.nextCursor;
      }
    } catch {
      // Experimental item pagination may be unavailable for a stored task.
      // The summary conversation remains useful without progress details.
      return turns;
    }
    if (!updates.length) {
      this.latestUpdatesCache = { key, status: latest.status, checkedAt: Date.now(), updates: [] };
      return turns;
    }
    updates.sort((a, b) => a.at - b.at);
    const texts = updates.map(update => update.text).filter((text, index, all) =>
      text !== latest.assistant && (index === 0 || text !== all[index - 1])).slice(-12);
    this.latestUpdatesCache = { key, status: latest.status, checkedAt: Date.now(), updates: texts };
    if (!texts.length) return turns;
    return [...turns.slice(0, -1), { ...latest, updates: texts }];
  }

  stop() {
    this.lifecycleEpoch += 1;
    const child = this.child;
    if (child && child.exitCode === null) {
      this.closing = new Promise<boolean>(resolve => {
        const timeout = setTimeout(() => resolve(false), 5_000);
        child.once("exit", () => { clearTimeout(timeout); resolve(true); });
      });
    }
    this.starting = null;
    this.buffer = "";
    this.latestUpdatesCache = null;
    this.fail(new Error("codex_mirror_stopped"));
  }
}
