import type { LiveConnectionResult } from "../../../shared/desktop-live-connection";
import { DESKTOP_MCP_TUNNEL_ACCOUNT_SESSION_HEADER } from "../../../shared/desktop-mcp-tunnel";
import { ROOM_INTERPRETER_ROOM_ID_PATTERN } from "../../../shared/room-interpreter-mcp";
import type { ActiveDesktopAccount } from "./active-account-session";

/** Native-main only. The provider key remains in protected profile storage. */
export async function configureNativeRoomInterpreter(input: {
  origin: string; desktopSecret: string; account: ActiveDesktopAccount;
  roomId: string; preparationSessionId: string; generation: number;
  hasCurrentProfileKey: () => boolean;
  readAccount: () => Promise<ActiveDesktopAccount>;
  fetchImpl?: typeof fetch;
}): Promise<LiveConnectionResult> {
  let origin: URL;
  try { origin = new URL(input.origin); } catch { return { ok: false, code: "request_rejected" }; }
  if (origin.protocol !== "http:" || origin.hostname !== "127.0.0.1" || !origin.port ||
      origin.pathname !== "/" || origin.search || origin.hash ||
      input.account.accountType !== "developer" ||
      !ROOM_INTERPRETER_ROOM_ID_PATTERN.test(input.roomId) ||
      !/^room_interpreter:[0-9a-f-]{36}$/iu.test(input.preparationSessionId) ||
      !Number.isSafeInteger(input.generation) || input.generation < 1 ||
      !input.desktopSecret) return { ok: false, code: "request_rejected" };
  if (!input.hasCurrentProfileKey()) return { ok: false, code: "missing_key" };
  let current: ActiveDesktopAccount;
  try { current = await input.readAccount(); }
  catch { return { ok: false, code: "account_changed" }; }
  if (current.sessionId !== input.account.sessionId || current.profileId !== input.account.profileId ||
      current.accountType !== "developer" || !input.hasCurrentProfileKey())
    return { ok: false, code: "account_changed" };
  let response: Response;
  try {
    response = await (input.fetchImpl ?? fetch)(
      `${origin.origin}/api/agi/realtime/rooms/${encodeURIComponent(input.roomId)}/interpreter-configure`, {
        method: "POST", redirect: "error", signal: AbortSignal.timeout(10_000),
        headers: { Accept: "application/json", "Content-Type": "application/json",
          "X-Casimir-Desktop-Session": input.desktopSecret,
          [DESKTOP_MCP_TUNNEL_ACCOUNT_SESSION_HEADER]: input.account.sessionId },
        body: JSON.stringify({ interpreter_session_id: input.preparationSessionId,
          generation: input.generation }),
      });
  } catch { return { ok: false, code: "room_interpreter_configuration_unconfirmed" }; }
  const body = await response.json().catch(() => null) as Record<string, unknown> | null;
  if (!response.ok) return { ok: false, code: response.status === 403 || response.status === 409
    ? "room_interpreter_configuration_rejected" : "room_interpreter_configuration_unconfirmed" };
  const session = body?.session as Record<string, unknown> | undefined;
  if (body?.schema !== "helix.room_interpreter_native_configuration.v1" ||
      body.room_id !== input.roomId || body.model_input !== false ||
      body.provider_calls !== 0 || body.shared_ai_active !== false ||
      session?.state !== "configured" || session.room_id !== input.roomId ||
      typeof session.interpreter_session_id !== "string" ||
      !/^room_interpreter:[0-9a-f-]{36}$/iu.test(session.interpreter_session_id) ||
      session.interpreter_session_id === input.preparationSessionId ||
      session.generation !== input.generation + 1 ||
      session.credential_source !== "host_native_profile" ||
      session.expected_payer !== "host_openai_project" || session.usage_ceiling_turns !== 1)
    return { ok: false, code: "room_interpreter_configuration_unconfirmed" };
  return { ok: true, code: "room_interpreter_configured" };
}

/** Native-main selection for an OAuth-connected hosted room. The key never
 * leaves protected profile storage; the local service sends only node proof. */
export async function selectNativeHostedRoomInterpreterKey(input: {
  origin: string; desktopSecret: string; account: ActiveDesktopAccount;
  roomId: string; preparationSessionId: string; generation: number;
  hasCurrentProfileKey: () => boolean;
  readAccount: () => Promise<ActiveDesktopAccount>;
  fetchImpl?: typeof fetch;
}): Promise<LiveConnectionResult> {
  let origin: URL;
  try { origin = new URL(input.origin); } catch { return { ok: false, code: "request_rejected" }; }
  if (origin.protocol !== "http:" || origin.hostname !== "127.0.0.1" || !origin.port ||
      origin.pathname !== "/" || origin.search || origin.hash ||
      input.account.accountType !== "developer" ||
      !ROOM_INTERPRETER_ROOM_ID_PATTERN.test(input.roomId) ||
      !/^room_interpreter:[0-9a-f-]{36}$/iu.test(input.preparationSessionId) ||
      !Number.isSafeInteger(input.generation) || input.generation < 1 || !input.desktopSecret)
    return { ok: false, code: "request_rejected" };
  if (!input.hasCurrentProfileKey()) return { ok: false, code: "missing_key" };
  const sameAccount = (value: ActiveDesktopAccount) =>
    value.sessionId === input.account.sessionId && value.profileId === input.account.profileId &&
    value.accountType === "developer";
  try {
    if (!sameAccount(await input.readAccount()) || !input.hasCurrentProfileKey())
      return { ok: false, code: "account_changed" };
  } catch { return { ok: false, code: "account_changed" }; }
  let response: Response;
  try {
    response = await (input.fetchImpl ?? fetch)(
      `${origin.origin}/api/agi/realtime/rooms/${encodeURIComponent(input.roomId)}/hosted-interpreter-key-select`, {
        method: "POST", redirect: "error", signal: AbortSignal.timeout(15_000),
        headers: { Accept: "application/json", "Content-Type": "application/json",
          "X-Casimir-Desktop-Session": input.desktopSecret,
          [DESKTOP_MCP_TUNNEL_ACCOUNT_SESSION_HEADER]: input.account.sessionId },
        body: JSON.stringify({ interpreter_session_id: input.preparationSessionId,
          generation: input.generation }),
      });
  } catch { return { ok: false, code: "room_interpreter_configuration_unconfirmed" }; }
  const body = await response.json().catch(() => null) as Record<string, unknown> | null;
  if (!response.ok) return { ok: false, code: response.status === 400 || response.status === 403 ||
    response.status === 409 ? "room_interpreter_configuration_rejected" :
      "room_interpreter_configuration_unconfirmed" };
  const session = body?.session as Record<string, unknown> | undefined;
  if (body?.schema !== "helix.hosted_room_interpreter_native_selection.v1" ||
      body.room_id !== input.roomId || body.model_input !== false ||
      body.provider_calls !== 0 || body.shared_ai_active !== false ||
      session?.state !== "configured" || session.room_id !== input.roomId ||
      session.generation !== input.generation + 1 ||
      typeof session.interpreter_session_id !== "string" ||
      !/^room_interpreter:[0-9a-f-]{36}$/iu.test(session.interpreter_session_id) ||
      session.interpreter_session_id === input.preparationSessionId ||
      session.credential_source !== "host_native_profile" ||
      session.expected_payer !== "host_openai_project" ||
      session.usage_ceiling_turns !== 1 || session.shared_ai_active !== false ||
      session.provider_calls !== 0)
    return { ok: false, code: "room_interpreter_configuration_unconfirmed" };
  try {
    if (!sameAccount(await input.readAccount()) || !input.hasCurrentProfileKey())
      return { ok: false, code: "account_changed" };
  } catch { return { ok: false, code: "account_changed" }; }
  return { ok: true, code: "room_hosted_interpreter_key_selected" };
}
