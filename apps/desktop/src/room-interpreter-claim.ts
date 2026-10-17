import { roomInterpreterAdmittedTurnSchema, type RoomInterpreterAdmittedTurn } from "../../../shared/room-interpreter-admission";
import { DESKTOP_MCP_TUNNEL_ACCOUNT_SESSION_HEADER } from "../../../shared/desktop-mcp-tunnel";
import { ROOM_INTERPRETER_ROOM_ID_PATTERN } from "../../../shared/room-interpreter-mcp";
import type { ActiveDesktopAccount } from "./active-account-session";

export type NativeRoomInterpreterClaimResult =
  | { ok: true; requestId: string; leaseId: string; claimExpiresAt: string; turn: RoomInterpreterAdmittedTurn }
  | { ok: false; code: "request_rejected" | "missing_key" | "account_changed" | "claim_unconfirmed" };

/** Native-main pickup only. A failed or lost response must never be retried automatically. */
export async function claimNativeRoomInterpreterTurn(input: {
  origin: string; desktopSecret: string; account: ActiveDesktopAccount;
  roomId: string; requestId: string; leaseId: string;
  hasCurrentProfileKey: () => boolean;
  readAccount: () => Promise<ActiveDesktopAccount>;
  fetchImpl?: typeof fetch; signal?: AbortSignal;
}): Promise<NativeRoomInterpreterClaimResult> {
  let origin: URL;
  try { origin = new URL(input.origin); } catch { return { ok: false, code: "request_rejected" }; }
  if (origin.protocol !== "http:" || origin.hostname !== "127.0.0.1" || !origin.port ||
      origin.pathname !== "/" || origin.search || origin.hash ||
      input.account.accountType !== "developer" || !input.desktopSecret ||
      !ROOM_INTERPRETER_ROOM_ID_PATTERN.test(input.roomId) ||
      !/^room_interpreter_turn:[0-9a-f-]{36}$/iu.test(input.requestId) ||
      !/^room_interpreter_mcp_lease:[0-9a-f-]{36}$/iu.test(input.leaseId))
    return { ok: false, code: "request_rejected" };
  if (!input.hasCurrentProfileKey()) return { ok: false, code: "missing_key" };
  const sameAccount = async () => {
    const current = await input.readAccount().catch(() => null);
    return !input.signal?.aborted && current?.sessionId === input.account.sessionId &&
      current?.profileId === input.account.profileId && current?.accountType === "developer" &&
      input.hasCurrentProfileKey();
  };
  if (!await sameAccount()) return { ok: false, code: "account_changed" };
  let response: Response;
  try {
    response = await (input.fetchImpl ?? fetch)(
      `${origin.origin}/api/agi/realtime/rooms/${encodeURIComponent(input.roomId)}/interpreter-turn-claim`, {
        method: "POST", redirect: "error", signal: input.signal
          ? AbortSignal.any([input.signal, AbortSignal.timeout(10_000)])
          : AbortSignal.timeout(10_000),
        headers: { Accept: "application/json", "Content-Type": "application/json",
          "X-Casimir-Desktop-Session": input.desktopSecret,
          [DESKTOP_MCP_TUNNEL_ACCOUNT_SESSION_HEADER]: input.account.sessionId },
        body: JSON.stringify({ request_id: input.requestId, lease_id: input.leaseId }),
      });
  } catch { return { ok: false, code: "claim_unconfirmed" }; }
  if (!response.ok) { await response.body?.cancel(); return { ok: false, code: "claim_unconfirmed" }; }
  const body = await response.json().catch(() => null) as Record<string, unknown> | null;
  if (!await sameAccount()) return { ok: false, code: "account_changed" };
  const parsed = roomInterpreterAdmittedTurnSchema.safeParse(body?.turn);
  if (body?.schema !== "helix.room_interpreter_claimed_turn.v1" ||
      body.request_id !== input.requestId || body.lease_id !== input.leaseId ||
      body.provider_calls !== 0 || !parsed.success || parsed.data.room_id !== input.roomId ||
      typeof body.claim_expires_at !== "string" ||
      !Number.isFinite(Date.parse(body.claim_expires_at)) ||
      Date.parse(body.claim_expires_at) <= Date.now() + 1_000 ||
      Date.parse(body.claim_expires_at) > Date.now() + 15_000)
    return { ok: false, code: "claim_unconfirmed" };
  return { ok: true, requestId: input.requestId, leaseId: input.leaseId,
    claimExpiresAt: body.claim_expires_at, turn: parsed.data };
}
