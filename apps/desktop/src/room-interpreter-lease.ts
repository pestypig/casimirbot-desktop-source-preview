import { DESKTOP_MCP_TUNNEL_ACCOUNT_SESSION_HEADER } from "../../../shared/desktop-mcp-tunnel";
import { ROOM_INTERPRETER_ROOM_ID_PATTERN } from "../../../shared/room-interpreter-mcp";
import type { ActiveDesktopAccount } from "./active-account-session";

export type NativeRoomInterpreterMcpLease = {
  roomId: string; interpreterSessionId: string; generation: number;
  leaseId: string; expiresAt: string; bearerToken: string;
};
export type NativeRoomInterpreterMcpLeaseResult =
  | { ok: true; lease: NativeRoomInterpreterMcpLease }
  | { ok: false; code: "request_rejected" | "account_changed" | "lease_unconfirmed" };

/** Issues a short room-only bearer into native memory; it never enters renderer state. */
export async function issueNativeRoomInterpreterMcpLease(input: {
  origin: string; desktopSecret: string; account: ActiveDesktopAccount;
  roomId: string; interpreterSessionId: string; generation: number;
  readAccount: () => Promise<ActiveDesktopAccount>;
  fetchImpl?: typeof fetch; signal?: AbortSignal;
}): Promise<NativeRoomInterpreterMcpLeaseResult> {
  let origin: URL;
  try { origin = new URL(input.origin); } catch { return { ok: false, code: "request_rejected" }; }
  if (origin.protocol !== "http:" || origin.hostname !== "127.0.0.1" || !origin.port ||
      origin.pathname !== "/" || origin.search || origin.hash || !input.desktopSecret ||
      input.account.accountType !== "developer" ||
      !ROOM_INTERPRETER_ROOM_ID_PATTERN.test(input.roomId) ||
      !/^room_interpreter:[0-9a-f-]{36}$/iu.test(input.interpreterSessionId) ||
      !Number.isSafeInteger(input.generation) || input.generation < 1)
    return { ok: false, code: "request_rejected" };
  const sameAccount = async () => {
    const current = await input.readAccount().catch(() => null);
    return !input.signal?.aborted && current?.sessionId === input.account.sessionId &&
      current?.profileId === input.account.profileId && current?.accountType === "developer";
  };
  if (!await sameAccount()) return { ok: false, code: "account_changed" };
  let response: Response;
  try {
    response = await (input.fetchImpl ?? fetch)(
      `${origin.origin}/api/agi/realtime/rooms/${encodeURIComponent(input.roomId)}/interpreter-mcp-lease`, {
        method: "POST", redirect: "error", signal: input.signal
          ? AbortSignal.any([input.signal, AbortSignal.timeout(10_000)])
          : AbortSignal.timeout(10_000),
        headers: { Accept: "application/json", "Content-Type": "application/json",
          "X-Casimir-Desktop-Session": input.desktopSecret,
          [DESKTOP_MCP_TUNNEL_ACCOUNT_SESSION_HEADER]: input.account.sessionId },
        body: JSON.stringify({ interpreter_session_id: input.interpreterSessionId,
          generation: input.generation }),
      });
  } catch { return { ok: false, code: "lease_unconfirmed" }; }
  if (!response.ok) { await response.body?.cancel(); return { ok: false, code: "lease_unconfirmed" }; }
  const body = await response.json().catch(() => null) as Record<string, unknown> | null;
  if (!await sameAccount()) return { ok: false, code: "account_changed" };
  if (body?.schema !== "helix.room_interpreter_mcp_lease.v1" ||
      body.room_id !== input.roomId || body.interpreter_session_id !== input.interpreterSessionId ||
      body.generation !== input.generation ||
      typeof body.lease_id !== "string" ||
      !/^room_interpreter_mcp_lease:[0-9a-f-]{36}$/iu.test(body.lease_id) ||
      typeof body.bearer_token !== "string" ||
      !/^cb_room_int_mcp_[A-Za-z0-9_-]{43}$/u.test(body.bearer_token) ||
      typeof body.expires_at !== "string" ||
      !Number.isFinite(Date.parse(body.expires_at)) ||
      Date.parse(body.expires_at) <= Date.now() + 30_000 ||
      !Array.isArray(body.allowed_tools) || body.allowed_tools.length !== 1 ||
      body.allowed_tools[0] !== "helix_room_interpreter_status" ||
      body.model_input !== false || body.provider_calls !== 0)
    return { ok: false, code: "lease_unconfirmed" };
  return { ok: true, lease: { roomId: input.roomId, interpreterSessionId: input.interpreterSessionId,
    generation: input.generation, leaseId: body.lease_id, expiresAt: body.expires_at,
    bearerToken: body.bearer_token } };
}
