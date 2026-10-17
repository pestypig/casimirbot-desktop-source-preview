/** Native registration for the attended hosted-room interpreter. The renderer
 * receives only bounded status; leases, released text and provider IDs stay
 * inside the owner-bound service and native provider adapter. */
import type { BrowserWindow, Session } from "electron";
import type { ActiveDesktopAccount } from "./active-account-session";
import type { LiveConnectionStore } from "./live-connection-store";
import { createLiveConnectionIpc } from "./live-connection-ipc";
import { projectHostedRoomInterpreterCanaryResult, runHostedRoomInterpreterCanary } from
  "./hosted-room-interpreter-canary";
import { HostedRoomInterpreterEvaluationRunner, projectHostedRoomEvaluationResult } from
  "./hosted-room-interpreter-evaluation-runner";
import { configureNativeRoomInterpreter, selectNativeHostedRoomInterpreterKey } from
  "./room-interpreter-configuration";

export function createDesktopHostedRoomConnection(input: {
  origin: string;
  desktopSecret: string;
  mainWindow: () => BrowserWindow | null;
  isQuitting: () => boolean;
  trustedUrl: (url: string) => boolean;
  readAccount: (session: Session) => Promise<ActiveDesktopAccount>;
  store: LiveConnectionStore;
  runner: HostedRoomInterpreterEvaluationRunner;
}) {
  const readOwnerAccount = () => {
    const window = input.mainWindow();
    if (!window || window.isDestroyed() || input.isQuitting()) throw Error("account_unavailable");
    return input.readAccount(window.webContents.session);
  };
  const readCapturedAccount = (ownerWindow: BrowserWindow) => {
    const ownerSession = ownerWindow.webContents.session;
    return async () => {
      if (ownerWindow !== input.mainWindow() || ownerWindow.isDestroyed() || input.isQuitting())
        throw Error("account_changed");
      return input.readAccount(ownerSession);
    };
  };
  const captureOwner = () => {
    const window = input.mainWindow();
    return window && !window.isDestroyed() && !input.isQuitting() ? window : null;
  };

  return createLiveConnectionIpc({
    mainSender: () => input.mainWindow()?.webContents,
    trustedUrl: input.trustedUrl,
    readAccount: readOwnerAccount,
    store: input.store,
    closeRetainedRoomConversations: (profileId, key) =>
      input.runner.closeRetainedForProfile(profileId, key),
    hostedRoomInterpreterEnabled: () => process.env.HELIX_HOSTED_ROOM_INTERPRETER_CANARY_ENABLED === "1",
    hostedRoomEvaluationEnabled: () => process.env.HELIX_HOSTED_ROOM_INTERPRETER_EVALUATION_ENABLED === "1",
    configureRoomInterpreter: async (account, roomId, preparationSessionId, generation) => {
      const ownerWindow = captureOwner();
      if (!ownerWindow) return { ok: false, code: "request_rejected" };
      return configureNativeRoomInterpreter({ origin: input.origin, desktopSecret: input.desktopSecret,
        account, roomId, preparationSessionId, generation,
        hasCurrentProfileKey: () => Boolean(input.store.keyForProfile(account.profileId)),
        readAccount: readCapturedAccount(ownerWindow),
      });
    },
    selectHostedRoomInterpreterKey: async (account, roomId, preparationSessionId, generation) => {
      const ownerWindow = captureOwner();
      if (!ownerWindow) return { ok: false, code: "request_rejected" };
      return selectNativeHostedRoomInterpreterKey({ origin: input.origin, desktopSecret: input.desktopSecret,
        account, roomId, preparationSessionId, generation,
        hasCurrentProfileKey: () => Boolean(input.store.keyForProfile(account.profileId)),
        readAccount: readCapturedAccount(ownerWindow),
      });
    },
    runHostedRoomInterpreter: async (account, roomId, interpreterSessionId, generation, requestId, signal) => {
      if (process.env.HELIX_HOSTED_ROOM_INTERPRETER_CANARY_ENABLED !== "1")
        return { ok: false, code: "room_hosted_interpreter_not_enabled" };
      const ownerWindow = captureOwner();
      if (!ownerWindow) return { ok: false, code: "request_rejected" };
      const turn = await runHostedRoomInterpreterCanary({ origin: input.origin,
        desktopSecret: input.desktopSecret, account, roomId, interpreterSessionId, generation,
        requestId, signal,
        keyForProfile: () => input.store.keyForProfile(account.profileId),
        readAccount: readCapturedAccount(ownerWindow),
      });
      return projectHostedRoomInterpreterCanaryResult(turn);
    },
    runHostedRoomEvaluation: async (account, roomId, interpreterSessionId, generation,
      requestId, turnOrdinal, signal) => {
      if (process.env.HELIX_HOSTED_ROOM_INTERPRETER_EVALUATION_ENABLED !== "1")
        return { ok: false, code: "room_hosted_interpreter_not_enabled" };
      const ownerWindow = captureOwner();
      if (!ownerWindow) return { ok: false, code: "request_rejected" };
      const turn = await input.runner.run({ origin: input.origin,
        desktopSecret: input.desktopSecret, account, roomId, interpreterSessionId,
        generation, requestId, turnOrdinal, signal,
        keyForProfile: () => input.store.keyForProfile(account.profileId),
        readAccount: readCapturedAccount(ownerWindow),
      });
      return projectHostedRoomEvaluationResult(turn);
    },
  });
}
