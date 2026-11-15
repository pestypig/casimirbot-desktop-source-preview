import crypto from "node:crypto";
import { PersonalMcpInstallationKeyStore } from
  "./personal-mcp-installation-key-store";
import { personalTotpHandoffProofMessage,
  type PersonalTotpHandoffRequest } from
  "../../../server/services/helix-account/personal-totp-handoff-claim";
import { personalMcpInitialApprovalTargetRef,
  type PersonalMcpApprovalTarget } from
  "../../../server/services/helix-account/personal-mcp-target-ref";

const endpoint = "https://casimirbot.com/api/account/personal-totp/p1-handoff/redeem";
const MAX_RESPONSE_BYTES = 9_000;
const deny = (): never => { throw new Error("personal_mcp_p1_handoff_required"); };

export type PersonalMcpP1NativeBinding = Readonly<{
  profileId: string;
  sessionId: string;
  auth0Subject: string;
  installationId: string;
  deviceId: string;
  serviceEpoch: string;
  recoveryGeneration: number;
  identityBindingRevision: number;
}>;

function sameBinding(a: PersonalMcpP1NativeBinding,
  b: PersonalMcpP1NativeBinding): boolean {
  return a.profileId === b.profileId && a.sessionId === b.sessionId &&
    a.auth0Subject === b.auth0Subject &&
    a.installationId === b.installationId && a.deviceId === b.deviceId &&
    a.serviceEpoch === b.serviceEpoch &&
    a.recoveryGeneration === b.recoveryGeneration &&
    a.identityBindingRevision === b.identityBindingRevision;
}

async function boundedJson(response: Response): Promise<Record<string, unknown>> {
  const body = response.body;
  if (!body) return deny();
  const reader = body.getReader();
  const chunks: Buffer[] = [];
  let length = 0;
  try {
    for (;;) {
      const next = await reader.read();
      if (next.done) break;
      length += next.value.byteLength;
      if (length > MAX_RESPONSE_BYTES) deny();
      chunks.push(Buffer.from(next.value));
    }
    const parsed = JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) deny();
    return parsed as Record<string, unknown>;
  } catch {
    void reader.cancel().catch(() => undefined);
    return deny();
  } finally { reader.releaseLock(); }
}

export function createPersonalMcpP1HandoffHttpClient(input: Readonly<{
  keyStore: PersonalMcpInstallationKeyStore;
  readCurrentNativeBinding: () => Promise<PersonalMcpP1NativeBinding>;
  fetchImpl?: typeof fetch;
  now?: () => Date;
}>): (receiptToken: string, target: PersonalMcpApprovalTarget) => Promise<string> {
  return async (receiptToken, target) => {
    try {
      personalMcpInitialApprovalTargetRef(target);
      const context = input.keyStore.context;
      const current = await input.readCurrentNativeBinding();
      if (current.profileId !== context.profileId ||
          current.auth0Subject !== context.auth0Subject ||
          current.installationId !== context.installationId ||
          current.deviceId !== context.deviceId ||
          target.installationId !== context.installationId ||
          target.deviceId !== context.deviceId) deny();
      const key = (await input.keyStore.read()) ?? deny();
      const unsigned: Omit<PersonalTotpHandoffRequest, "signature"> = {
        receiptToken, target,
        nativeProfileId: current.profileId,
        nativeSessionId: current.sessionId,
        nativeServiceEpoch: current.serviceEpoch,
        nativeRecoveryGeneration: current.recoveryGeneration,
        nativeIdentityBindingRevision: current.identityBindingRevision,
        signedAt: (input.now ?? (() => new Date()))().toISOString(),
        nonce: crypto.randomBytes(24).toString("base64url"),
      };
      const signature = crypto.sign(null,
        Buffer.from(personalTotpHandoffProofMessage(unsigned)),
        key.privateKey).toString("base64url");
      const request: PersonalTotpHandoffRequest = { ...unsigned, signature };
      const response = await (input.fetchImpl ?? fetch)(endpoint, {
        method: "POST", credentials: "omit", cache: "no-store",
        redirect: "error", headers: {
          Accept: "application/json", "Content-Type": "application/json",
        },
        body: JSON.stringify(request), signal: AbortSignal.timeout(5_000),
      });
      if (response.status !== 200 ||
          !response.headers.get("Content-Type")?.toLowerCase()
            .startsWith("application/json")) deny();
      const contentLength = response.headers.get("Content-Length");
      if (contentLength !== null &&
          (!/^\d{1,5}$/u.test(contentLength) ||
           Number(contentLength) > MAX_RESPONSE_BYTES)) deny();
      const result = await boundedJson(response);
      const claim = result.claim;
      if (result.ok !== true || typeof claim !== "string" ||
          claim.length < 1 || claim.length > 8_192) return deny();
      const after = await input.readCurrentNativeBinding();
      const currentKey = (await input.keyStore.read()) ?? deny();
      if (!sameBinding(current, after) ||
          currentKey.keyThumbprint !== key.keyThumbprint) deny();
      return claim;
    } catch { return deny(); }
  };
}
