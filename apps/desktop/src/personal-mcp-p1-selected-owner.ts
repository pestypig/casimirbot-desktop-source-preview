import { parsePersonalMcpRegistrationAccount,
  type PersonalMcpRegistrationAccount } from
  "./personal-mcp-device-registration-account";
import { withPersonalMcpP1Deadline } from "./personal-mcp-p1-deadline";

const deny = (): never => { throw Error("personal_mcp_p1_owner_changed"); };

export function createPersonalMcpP1SelectedOwnerCheck(input: Readonly<{
  expected: PersonalMcpRegistrationAccount;
  serviceOrigin: string;
  fetchAccount: typeof fetch;
  isOwnerWindowCurrent: () => boolean;
  onStage?: (stage: "window" | "request" | "response" | "account" | "profile" | "session" | "subject" | "window_recheck") => void;
}>): () => Promise<void> {
  let origin: URL;
  try {
    origin = new URL(input.serviceOrigin);
    if (origin.protocol !== "http:" || origin.hostname !== "127.0.0.1" ||
        !origin.port || origin.origin !== input.serviceOrigin ||
        origin.pathname !== "/" || origin.search || origin.hash ||
        origin.username || origin.password) deny();
  } catch { return deny(); }
  return async () => {
    try {
      input.onStage?.("window");
      if (!input.isOwnerWindowCurrent()) deny();
      input.onStage?.("request");
      const response = await withPersonalMcpP1Deadline(input.fetchAccount(
        new URL("/api/account/session/native-identity", origin), {
          method: "GET", credentials: "include", cache: "no-store",
          headers: { Accept: "application/json" },
          signal: AbortSignal.timeout(12_000),
        }), 13_000);
      input.onStage?.("response");
      const current = response.ok ? parsePersonalMcpRegistrationAccount(
        await withPersonalMcpP1Deadline(response.json(), 13_000)
          .catch(() => null)) : null;
      input.onStage?.("account");
      if (!current) return deny();
      input.onStage?.("profile");
      if (current.profileId !== input.expected.profileId) deny();
      input.onStage?.("session");
      if (current.sessionId !== input.expected.sessionId) deny();
      input.onStage?.("subject");
      if (current.auth0Subject !== input.expected.auth0Subject) deny();
      input.onStage?.("window_recheck");
      if (!input.isOwnerWindowCurrent()) deny();
    } catch { return deny(); }
  };
}
