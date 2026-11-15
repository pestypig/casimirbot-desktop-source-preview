import type { LiveConnectionResult } from "../../../shared/desktop-live-connection";
import { LIVE_CONNECTION_MODELS, type LiveConnectionModel } from "../../../shared/desktop-live-connection";
import { ROOM_INTERPRETER_ROOM_ID_PATTERN } from "../../../shared/room-interpreter-mcp";
import type { ActiveDesktopAccount } from "./active-account-session";
import { validGeminiConnectionKey, validLiveConnectionKey, type LiveConnectionStore } from "./live-connection-store";

type Frame = { url: string };
type Sender = { mainFrame: Frame; isDestroyed: () => boolean };
type Event = { sender: Sender; senderFrame?: Frame | null };
export function createLiveConnectionIpc(input: {
  mainSender: () => Sender | undefined; trustedUrl: (url: string) => boolean;
  readAccount: () => Promise<ActiveDesktopAccount>; store: LiveConnectionStore;
  configureRoomInterpreter?: (account: ActiveDesktopAccount, roomId: string,
    sessionId: string, generation: number) => Promise<LiveConnectionResult>;
  selectHostedRoomInterpreterKey?: (account: ActiveDesktopAccount, roomId: string,
    sessionId: string, generation: number) => Promise<LiveConnectionResult>;
  runHostedRoomInterpreter?: (account: ActiveDesktopAccount, roomId: string,
    sessionId: string, generation: number, requestId: string,
    signal: AbortSignal) => Promise<LiveConnectionResult>;
  runHostedRoomEvaluation?: (account: ActiveDesktopAccount, roomId: string,
    sessionId: string, generation: number, requestId: string,
    turnOrdinal: 1 | 2, signal: AbortSignal) => Promise<LiveConnectionResult>;
  closeRetainedRoomConversations?: (profileId: string, key: string | null) => Promise<boolean>;
  hostedRoomInterpreterEnabled?: () => boolean;
  hostedRoomEvaluationEnabled?: () => boolean;
}) {
  const activeHostedTurns = new Map<string, { controller: AbortController; profileId: string }>();
  const rotatingProfiles = new Set<string>();
  return async (event: Event, request: unknown): Promise<LiveConnectionResult> => {
    const trusted = () => event.sender === input.mainSender() && !event.sender.isDestroyed() &&
      event.senderFrame === event.sender.mainFrame && input.trustedUrl(event.senderFrame?.url ?? "");
    if (!trusted() || !request || typeof request !== "object" || Array.isArray(request))
      return { ok: false, code: "request_rejected" };
    const value = request as Record<string, unknown>;
    const allowed = value.action === "save" || value.action === "gemini_save" ? ["action", "key"] : value.action === "test" ? ["action", "model"] :
      value.action === "conversation_send" ? ["action", "prompt", "turn_id"] :
      value.action === "conversation_stop" ? ["action", "turn_id"] : ["action"];
    if (value.action === "room_interpreter_configure" || value.action === "room_hosted_interpreter_key_select")
      allowed.splice(0, allowed.length, "action", "room_id", "interpreter_session_id", "generation");
    if (value.action === "room_hosted_interpreter_run")
      allowed.splice(0, allowed.length, "action", "room_id", "interpreter_session_id", "generation", "request_id");
    if (value.action === "room_hosted_interpreter_evaluation_run")
      allowed.splice(0, allowed.length, "action", "room_id", "interpreter_session_id",
        "generation", "request_id", "turn_ordinal");
    if (value.action === "room_hosted_interpreter_stop")
      allowed.splice(0, allowed.length, "action", "room_id", "request_id");
    if (Object.keys(value).some(key => !allowed.includes(key))) return { ok: false, code: "request_rejected" };
    let account: ActiveDesktopAccount;
    try { account = await input.readAccount(); } catch { return { ok: false, code: "sign_in_required" }; }
    const allowLauncherKey = account.accountType === "developer";
    try {
      if (!trusted()) return { ok: false, code: "account_changed" };
      if (value.action === "inspect") return { ok: true, code: "saved",
        state: input.store.inspect(account.profileId, allowLauncherKey),
        roomHostedInterpreterCanaryEnabled: input.hostedRoomInterpreterEnabled?.() === true,
        roomHostedInterpreterEvaluationEnabled: input.hostedRoomEvaluationEnabled?.() === true };
      if (value.action === "gemini_inspect") return { ok: true, code: "gemini_saved",
        state: input.store.inspectGemini(account.profileId),
        geminiReflectionProbeEnabled: account.accountType === "developer" };
      if (value.action === "gemini_test") {
        const result = await input.store.testGemini(account.profileId);
        const current = await input.readAccount().catch(() => null);
        if (!trusted() || !current || current.sessionId !== account.sessionId ||
            current.profileId !== account.profileId || current.accountType !== account.accountType)
          return { ok: false, code: "account_changed" };
        return result;
      }
      if (value.action === "gemini_reflection_probe") {
        if (account.accountType !== "developer") return { ok: false, code: "request_rejected" };
        const result = await input.store.testGeminiPublicContext(account.profileId);
        const current = await input.readAccount().catch(() => null);
        if (!trusted() || !current || current.sessionId !== account.sessionId ||
            current.profileId !== account.profileId || current.accountType !== account.accountType)
          return { ok: false, code: "account_changed" };
        return result;
      }
      if (value.action === "gemini_save" || value.action === "gemini_disconnect") {
        if (value.action === "gemini_save" && !validGeminiConnectionKey(
          typeof value.key === "string" ? value.key.trim() : value.key))
          return { ok: false, code: "gemini_invalid_key_format" };
        const current = await input.readAccount().catch(() => null);
        if (!trusted() || !current || current.sessionId !== account.sessionId ||
            current.profileId !== account.profileId || current.accountType !== account.accountType)
          return { ok: false, code: "account_changed" };
        return value.action === "gemini_save"
          ? input.store.saveGemini(account.profileId, value.key)
          : input.store.disconnectGemini(account.profileId);
      }
      if (value.action === "conversation_inspect") {
        const current = await input.readAccount();
        if (!trusted() || current.sessionId !== account.sessionId || current.profileId !== account.profileId ||
            current.accountType !== account.accountType)
          return { ok: false, code: "account_changed" };
        return { ok: true, code: "conversation_ready",
          conversation: input.store.conversationView(account.profileId, account.sessionId, allowLauncherKey) };
      }
      if (value.action === "conversation_clear") return await input.store.clearConversation(account.profileId, account.sessionId, allowLauncherKey);
      if (value.action === "conversation_stop") return await input.store.stopConversation(account.profileId, account.sessionId, value.turn_id, allowLauncherKey);
      if (value.action === "room_hosted_interpreter_stop") {
        if (account.accountType !== "developer" ||
            typeof value.room_id !== "string" || !ROOM_INTERPRETER_ROOM_ID_PATTERN.test(value.room_id) ||
            typeof value.request_id !== "string" ||
            !/^room_interpreter_turn:[0-9a-f-]{36}$/iu.test(value.request_id))
          return { ok: false, code: "request_rejected" };
        const active = activeHostedTurns.get(`${account.sessionId}:${value.room_id}:${value.request_id}`);
        if (!active) return { ok: false, code: "room_hosted_interpreter_not_running" };
        active.controller.abort();
        return { ok: true, code: "room_hosted_interpreter_stop_requested" };
      }
      if (value.action === "save" || value.action === "disconnect") {
        if (value.action === "save" &&
            (typeof value.key !== "string" || !validLiveConnectionKey(value.key.trim())))
          return { ok: false, code: "invalid_key_format" };
        if (rotatingProfiles.has(account.profileId)) return { ok: false, code: "conversation_busy" };
        rotatingProfiles.add(account.profileId);
        try {
          let activeTurnAborted = false;
          for (const active of activeHostedTurns.values()) {
            if (active.profileId !== account.profileId) continue;
            active.controller.abort();
            activeTurnAborted = true;
          }
          const oldKey = input.store.keyForProfile(account.profileId, allowLauncherKey);
          const retainedConfirmed = input.closeRetainedRoomConversations
            ? await input.closeRetainedRoomConversations(account.profileId, oldKey).catch(() => false)
            : true;
          const current = await input.readAccount().catch(() => null);
          if (!trusted() || !current || current.sessionId !== account.sessionId ||
              current.profileId !== account.profileId || current.accountType !== account.accountType)
            return { ok: false, code: "account_changed" };
          const changed = value.action === "save"
            ? input.store.save(account.profileId, value.key, allowLauncherKey)
            : input.store.disconnect(account.profileId, allowLauncherKey);
          return input.closeRetainedRoomConversations
            ? { ...changed, cleanupConfirmed: retainedConfirmed && !activeTurnAborted }
            : changed;
        } finally { rotatingProfiles.delete(account.profileId); }
      }
      if (value.action === "room_interpreter_configure" || value.action === "room_hosted_interpreter_key_select" ||
          value.action === "room_hosted_interpreter_run" ||
          value.action === "room_hosted_interpreter_evaluation_run") {
        if (account.accountType !== "developer" ||
            typeof value.room_id !== "string" || !ROOM_INTERPRETER_ROOM_ID_PATTERN.test(value.room_id) ||
            typeof value.interpreter_session_id !== "string" ||
              !/^room_interpreter:[0-9a-f-]{36}$/iu.test(value.interpreter_session_id) ||
            !Number.isSafeInteger(value.generation) || (value.generation as number) < 1 ||
            ((value.action === "room_hosted_interpreter_run" ||
              value.action === "room_hosted_interpreter_evaluation_run") &&
              (typeof value.request_id !== "string" ||
               !/^room_interpreter_turn:[0-9a-f-]{36}$/iu.test(value.request_id))) ||
            (value.action === "room_hosted_interpreter_evaluation_run" &&
              value.turn_ordinal !== 1 && value.turn_ordinal !== 2) ||
            !(value.action === "room_interpreter_configure" ? input.configureRoomInterpreter :
              value.action === "room_hosted_interpreter_key_select" ? input.selectHostedRoomInterpreterKey :
                value.action === "room_hosted_interpreter_evaluation_run"
                  ? input.runHostedRoomEvaluation : input.runHostedRoomInterpreter))
          return { ok: false, code: "request_rejected" };
        if (value.action === "room_hosted_interpreter_run" && !input.hostedRoomInterpreterEnabled?.())
          return { ok: false, code: "room_hosted_interpreter_not_enabled" };
        if (value.action === "room_hosted_interpreter_evaluation_run" &&
            !input.hostedRoomEvaluationEnabled?.())
          return { ok: false, code: "room_hosted_interpreter_not_enabled" };
        if (rotatingProfiles.has(account.profileId)) return { ok: false, code: "room_hosted_interpreter_busy" };
        if (!input.store.keyForProfile(account.profileId, true)) return { ok: false, code: "missing_key" };
        if (value.action === "room_hosted_interpreter_run" ||
            value.action === "room_hosted_interpreter_evaluation_run") {
          const identity = `${account.sessionId}:${value.room_id}:${value.request_id}`;
          if (activeHostedTurns.has(identity)) return { ok: false, code: "room_hosted_interpreter_busy" };
          const controller = new AbortController();
          activeHostedTurns.set(identity, { controller, profileId: account.profileId });
          try {
            const result = value.action === "room_hosted_interpreter_evaluation_run"
              ? await input.runHostedRoomEvaluation!(account, value.room_id,
                value.interpreter_session_id, value.generation as number,
                value.request_id as string, value.turn_ordinal as 1 | 2, controller.signal)
              : await input.runHostedRoomInterpreter!(account, value.room_id,
                value.interpreter_session_id, value.generation as number,
                value.request_id as string, controller.signal);
            const current = await input.readAccount();
            if (!trusted() || current.sessionId !== account.sessionId || current.profileId !== account.profileId ||
                current.accountType !== account.accountType)
              return { ok: false, code: "account_changed" };
            return result;
          } finally { activeHostedTurns.delete(identity); }
        }
        const handler = value.action === "room_interpreter_configure" ? input.configureRoomInterpreter! :
          input.selectHostedRoomInterpreterKey!;
        const result = await handler(account, value.room_id,
          value.interpreter_session_id, value.generation as number);
        const current = await input.readAccount();
        if (!trusted() || current.sessionId !== account.sessionId || current.profileId !== account.profileId ||
            current.accountType !== account.accountType)
          return { ok: false, code: "account_changed" };
        return result;
      }
      if (value.action !== "test_chat" && value.action !== "conversation_send" &&
          (value.action !== "test" || !(LIVE_CONNECTION_MODELS as readonly unknown[]).includes(value.model)))
        return { ok: false, code: "request_rejected" };
      const result = value.action === "test_chat" ? await input.store.testChat(account.profileId, allowLauncherKey)
        : value.action === "conversation_send" ? await input.store.sendConversation(account.profileId, account.sessionId, value.prompt, value.turn_id, allowLauncherKey)
        : await input.store.test(account.profileId, value.model as LiveConnectionModel, allowLauncherKey);
      let current: ActiveDesktopAccount;
      try { current = await input.readAccount(); }
      catch {
        if (value.action === "conversation_send") void input.store.stopConversation(account.profileId, account.sessionId, value.turn_id);
        return { ok: false, code: "account_changed" };
      }
      if (!trusted() || current.sessionId !== account.sessionId || current.profileId !== account.profileId ||
          current.accountType !== account.accountType) {
        if (value.action === "conversation_send") void input.store.stopConversation(account.profileId, account.sessionId, value.turn_id);
        return { ok: false, code: "account_changed" };
      }
      return result;
    } catch { return { ok: false, code: "storage_unavailable" }; }
  };
}
