import { DESKTOP_MCP_TUNNEL_ACCOUNT_SESSION_HEADER } from "../../../shared/desktop-mcp-tunnel";
import { ROOM_INTERPRETER_ROOM_ID_PATTERN } from "../../../shared/room-interpreter-mcp";
import type { ActiveDesktopAccount } from "./active-account-session";

/** Non-consuming exact-claim check. A failure withholds provider input. */
export async function checkNativeRoomInterpreterClaim(input: {
  origin: string; desktopSecret: string; account: ActiveDesktopAccount;
  roomId: string; requestId: string; leaseId: string; claimExpiresAt: string;
  readAccount: () => Promise<ActiveDesktopAccount>;
  fetchImpl?: typeof fetch; signal?: AbortSignal;
}): Promise<boolean> {
  let origin: URL;
  try { origin = new URL(input.origin); } catch { return false; }
  if (origin.protocol !== "http:" || origin.hostname !== "127.0.0.1" || !origin.port ||
      origin.pathname !== "/" || origin.search || origin.hash || !input.desktopSecret ||
      input.account.accountType !== "developer" ||
      !ROOM_INTERPRETER_ROOM_ID_PATTERN.test(input.roomId) ||
      !/^room_interpreter_turn:[0-9a-f-]{36}$/iu.test(input.requestId) ||
      !/^room_interpreter_mcp_lease:[0-9a-f-]{36}$/iu.test(input.leaseId) ||
      !Number.isFinite(Date.parse(input.claimExpiresAt)) ||
      Date.parse(input.claimExpiresAt) <= Date.now() + 1_000) return false;
  const sameAccount = async () => {
    const current = await input.readAccount().catch(() => null);
    return !input.signal?.aborted && current?.sessionId === input.account.sessionId &&
      current?.profileId === input.account.profileId && current?.accountType === "developer";
  };
  if (!await sameAccount()) return false;
  try {
    const response = await (input.fetchImpl ?? fetch)(
      `${origin.origin}/api/agi/realtime/rooms/${encodeURIComponent(input.roomId)}/interpreter-turn-preflight`, {
        method: "POST", redirect: "error", signal: input.signal
          ? AbortSignal.any([input.signal, AbortSignal.timeout(5_000)])
          : AbortSignal.timeout(5_000),
        headers: { Accept: "application/json", "Content-Type": "application/json",
          "X-Casimir-Desktop-Session": input.desktopSecret,
          [DESKTOP_MCP_TUNNEL_ACCOUNT_SESSION_HEADER]: input.account.sessionId },
        body: JSON.stringify({ request_id: input.requestId, lease_id: input.leaseId }),
      });
    if (!response.ok) { await response.body?.cancel(); return false; }
    const value = await response.json().catch(() => null) as Record<string, unknown> | null;
    if (!await sameAccount()) return false;
    return value?.schema === "helix.room_interpreter_claim_preflight.v1" &&
      value.room_id === input.roomId && value.request_id === input.requestId &&
      value.lease_id === input.leaseId && value.claim_expires_at === input.claimExpiresAt &&
      value.context_current === true && value.model_input === false &&
      value.provider_calls === 0 && Date.parse(input.claimExpiresAt) > Date.now() + 1_000;
  } catch { return false; }
}
