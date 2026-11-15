import type { InitialPersonalMcpGrantRequest } from
  "../../../server/services/helix-account/personal-mcp-grant-issuer";
import type { PersonalMcpCurrentGrant } from
  "../../../server/services/helix-account/personal-mcp-service-admission";
import type { PersonalMcpApprovalTarget } from
  "../../../server/services/helix-account/personal-mcp-target-ref";
import { personalMcpInitialApprovalTargetRef } from
  "../../../server/services/helix-account/personal-mcp-target-ref";
import type { PersonalMcpP1NativeBinding } from
  "./personal-mcp-p1-handoff-http";
import type { PersonalMcpCredentialRecord } from
  "./personal-mcp-credential-store";
import { withPersonalMcpP1Deadline } from "./personal-mcp-p1-deadline";
import { personalMcpP1LoopbackFetch } from "./personal-mcp-p1-loopback-fetch";

const MAX_RESPONSE_BYTES = 32_768;
const deny = (): never => { throw new Error("personal_mcp_p1_issue_required"); };
class PersonalMcpP1TransportLoss extends Error {}
const epochPattern = /^[A-Za-z0-9_-]{43}$/u;

function exactLoopbackOrigin(value: string): URL {
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" || url.hostname !== "127.0.0.1" ||
        !url.port || url.pathname !== "/" || url.search || url.hash ||
        url.username || url.password || url.origin !== value) return deny();
    return url;
  } catch { return deny(); }
}

async function boundedJson(response: Response): Promise<Record<string, unknown>> {
  const body = response.body;
  if (!body) return deny();
  const declaredLength = response.headers.get("Content-Length");
  const expectedLength = declaredLength && /^(?:0|[1-9][0-9]*)$/u.test(declaredLength)
    ? Number(declaredLength) : null;
  if (expectedLength !== null &&
      (!Number.isSafeInteger(expectedLength) || expectedLength > MAX_RESPONSE_BYTES))
    return deny();
  const reader = body.getReader();
  const chunks: Buffer[] = [];
  let length = 0;
  try {
    for (;;) {
      let next: ReadableStreamReadResult<Uint8Array>;
      try { next = await reader.read(); }
      catch { throw new PersonalMcpP1TransportLoss(); }
      if (next.done) break;
      length += next.value.byteLength;
      if (length > MAX_RESPONSE_BYTES) return deny();
      chunks.push(Buffer.from(next.value));
      if (expectedLength !== null) {
        if (length > expectedLength) return deny();
        if (length === expectedLength) break;
      }
    }
    if (expectedLength !== null && length !== expectedLength) return deny();
    const parsed = JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
      return deny();
    return parsed as Record<string, unknown>;
  } catch (error) {
    void reader.cancel().catch(() => undefined);
    if (error instanceof PersonalMcpP1TransportLoss) throw error;
    return deny();
  } finally { reader.releaseLock(); }
}

function sameBinding(a: PersonalMcpP1NativeBinding,
  b: PersonalMcpP1NativeBinding): boolean {
  return a.profileId === b.profileId && a.sessionId === b.sessionId &&
    a.auth0Subject === b.auth0Subject &&
    a.installationId === b.installationId && a.deviceId === b.deviceId &&
    a.serviceEpoch === b.serviceEpoch &&
    a.recoveryGeneration === b.recoveryGeneration &&
    a.identityBindingRevision === b.identityBindingRevision;
}

export function createPersonalMcpP1IssueHttpClient(input: Readonly<{
  serviceOrigin: string;
  desktopSecret: string;
  readCurrentNativeBinding: () => Promise<PersonalMcpP1NativeBinding>;
  fetchImpl?: typeof fetch;
  now?: () => number;
}>): (claim: string, receiptToken: string,
  target: PersonalMcpApprovalTarget) => Promise<PersonalMcpCurrentGrant> {
  const origin = exactLoopbackOrigin(input.serviceOrigin);
  if (!epochPattern.test(input.desktopSecret)) deny();
  return async (claim, receiptToken, target) => {
    try {
      const targetRef = personalMcpInitialApprovalTargetRef(target);
      if (typeof claim !== "string" || claim.length < 1 || claim.length > 8_192 ||
          !/^stepup_[A-Za-z0-9_-]{43}$/u.test(receiptToken)) deny();
      const current = await input.readCurrentNativeBinding();
      if (target.installationId !== current.installationId ||
          target.deviceId !== current.deviceId) deny();
      const request: InitialPersonalMcpGrantRequest = {
        receiptToken, profileId: current.profileId,
        sessionId: current.sessionId, auth0Subject: current.auth0Subject,
        installationId: target.installationId, slotId: target.slotId,
        deviceId: target.deviceId,
        recoveryGeneration: current.recoveryGeneration,
        identityBindingRevision: current.identityBindingRevision,
        clientFingerprintSha256: target.clientFingerprintSha256,
        scopes: [...target.scopes],
      };
      const post = () => (input.fetchImpl ?? personalMcpP1LoopbackFetch)(
        new URL("/api/account/personal-mcp/p1-issue", origin), {
          method: "POST", credentials: "omit", cache: "no-store",
          redirect: "error", headers: {
            Accept: "application/json", "Content-Type": "application/json",
            "X-Casimir-Desktop-Session": input.desktopSecret,
            Cookie: `helix_session=${current.sessionId}`,
          },
          body: JSON.stringify({ claim, request }),
          signal: AbortSignal.timeout(10_000),
        });
      const read = async (): Promise<Record<string, unknown>> => {
        let response: Response;
        try { response = await post(); }
        catch { throw new PersonalMcpP1TransportLoss(); }
        if (response.status !== 200 ||
            !response.headers.get("Content-Type")?.toLowerCase()
              .startsWith("application/json")) deny();
        const contentLength = response.headers.get("Content-Length");
        if (contentLength !== null &&
            (!/^\d{1,5}$/u.test(contentLength) ||
             Number(contentLength) > MAX_RESPONSE_BYTES)) deny();
        return boundedJson(response);
      };
      let payload: Record<string, unknown>;
      try { payload = await read(); }
      catch (error) {
        if (!(error instanceof PersonalMcpP1TransportLoss)) throw error;
        const retryBinding = await input.readCurrentNativeBinding();
        if (!sameBinding(current, retryBinding)) deny();
        payload = await read();
      }
      const grant = payload.grant as Partial<PersonalMcpCurrentGrant> | undefined;
      const nowMs = (input.now ?? Date.now)();
      if (payload.ok !== true || !grant ||
          grant.status !== "active" ||
          typeof grant.grantId !== "string" ||
          !/^personal_grant_[A-Za-z0-9-]{36,80}$/u.test(grant.grantId) ||
          grant.profileId !== current.profileId ||
          grant.auth0Subject !== current.auth0Subject ||
          grant.installationId !== target.installationId ||
          grant.slotId !== target.slotId || grant.deviceId !== target.deviceId ||
          grant.recoveryGeneration !== current.recoveryGeneration ||
          grant.identityBindingRevision !== current.identityBindingRevision ||
          grant.clientFingerprintSha256 !== target.clientFingerprintSha256 ||
          grant.revision !== 0 ||
          !Number.isSafeInteger(grant.domainRecoveryGeneration) ||
          !Number.isSafeInteger(grant.domainFactorGeneration) ||
          (grant.domainFactorGeneration ?? 0) < 1 ||
          !Array.isArray(grant.scopes) ||
          grant.scopes.length !== target.scopes.length ||
          !target.scopes.every(scope => grant.scopes?.includes(scope)) ||
          typeof grant.issuedAt !== "string" ||
          typeof grant.expiresAt !== "string" ||
          !Number.isFinite(Date.parse(grant.issuedAt)) ||
          !Number.isFinite(Date.parse(grant.expiresAt)) ||
          !Number.isFinite(nowMs) ||
          Date.parse(grant.issuedAt) > nowMs + 5_000 ||
          Date.parse(grant.expiresAt) <= nowMs ||
          Date.parse(grant.expiresAt) - Date.parse(grant.issuedAt) >
            30 * 24 * 60 * 60_000 + 5_000) return deny();
      const after = await input.readCurrentNativeBinding();
      if (!sameBinding(current, after) ||
          personalMcpInitialApprovalTargetRef(target) !== targetRef) return deny();
      return grant as PersonalMcpCurrentGrant;
    } catch { return deny(); }
  };
}

export function createPersonalMcpP1RollbackHttpClient(input: Readonly<{
  serviceOrigin: string;
  desktopSecret: string;
  fetchImpl?: typeof fetch;
}>): (grant: PersonalMcpCurrentGrant,
  target: PersonalMcpApprovalTarget) => Promise<void> {
  const origin = exactLoopbackOrigin(input.serviceOrigin);
  if (!epochPattern.test(input.desktopSecret)) deny();
  return async (grant, target) => {
    try {
      personalMcpInitialApprovalTargetRef(target);
      if (grant.installationId !== target.installationId ||
          grant.slotId !== target.slotId || grant.deviceId !== target.deviceId ||
          grant.clientFingerprintSha256 !== target.clientFingerprintSha256 ||
          grant.scopes.length !== target.scopes.length ||
          !target.scopes.every(scope => grant.scopes.includes(scope))) deny();
      const response = await (input.fetchImpl ?? personalMcpP1LoopbackFetch)(
        new URL("/api/account/personal-mcp/p1-rollback", origin), {
          method: "POST", credentials: "omit", cache: "no-store",
          redirect: "error", headers: {
            Accept: "application/json", "Content-Type": "application/json",
            "X-Casimir-Desktop-Session": input.desktopSecret,
          },
          body: JSON.stringify({
            grantId: grant.grantId, profileId: grant.profileId,
            auth0Subject: grant.auth0Subject,
            installationId: grant.installationId, slotId: grant.slotId,
            deviceId: grant.deviceId,
            identityBindingRevision: grant.identityBindingRevision,
            recoveryGeneration: grant.recoveryGeneration,
            revision: grant.revision,
            clientFingerprintSha256: grant.clientFingerprintSha256,
            scopes: grant.scopes, expiresAt: grant.expiresAt,
          }),
          signal: AbortSignal.timeout(5_000),
        });
      if (response.status !== 200 ||
          !response.headers.get("Content-Type")?.toLowerCase()
            .startsWith("application/json")) deny();
      const payload = await boundedJson(response);
      if (payload.ok !== true || payload.revoked !== true) deny();
    } catch { return deny(); }
  };
}

export function createPersonalMcpP1StartHttpClient(input: Readonly<{
  serviceOrigin: string;
  desktopSecret: string;
  readCurrentNativeBinding: () => Promise<PersonalMcpP1NativeBinding>;
  discoveryPathForSlot: (slotId: string) => string;
  fetchImpl?: typeof fetch;
}>): (grant: PersonalMcpCurrentGrant,
  target: PersonalMcpApprovalTarget) => Promise<string> {
  const origin = exactLoopbackOrigin(input.serviceOrigin);
  if (!epochPattern.test(input.desktopSecret)) deny();
  return async (grant, target) => {
    try {
      personalMcpInitialApprovalTargetRef(target);
      const current = await input.readCurrentNativeBinding();
      if (grant.status !== "active" ||
          grant.profileId !== current.profileId ||
          grant.auth0Subject !== current.auth0Subject ||
          grant.installationId !== current.installationId ||
          grant.slotId !== target.slotId ||
          grant.deviceId !== current.deviceId ||
          grant.recoveryGeneration !== current.recoveryGeneration ||
          grant.identityBindingRevision !== current.identityBindingRevision ||
          grant.clientFingerprintSha256 !== target.clientFingerprintSha256 ||
          grant.scopes.length !== target.scopes.length ||
          !target.scopes.every(scope => grant.scopes.includes(scope))) deny();
      const expectedPath = input.discoveryPathForSlot(grant.slotId);
      if (typeof expectedPath !== "string" || !expectedPath ||
          expectedPath.length > 1024) deny();
      const response = await (input.fetchImpl ?? personalMcpP1LoopbackFetch)(
        new URL("/api/account/personal-mcp/p1-start", origin), {
          method: "POST", credentials: "omit", cache: "no-store",
          redirect: "error", headers: {
            Accept: "application/json", "Content-Type": "application/json",
            "X-Casimir-Desktop-Session": input.desktopSecret,
            Cookie: `helix_session=${current.sessionId}`,
          },
          body: JSON.stringify({
            grantId: grant.grantId, profileId: grant.profileId,
            sessionId: current.sessionId,
            auth0Subject: grant.auth0Subject,
            installationId: grant.installationId, slotId: grant.slotId,
            deviceId: grant.deviceId,
            identityBindingRevision: grant.identityBindingRevision,
            recoveryGeneration: grant.recoveryGeneration,
            revision: grant.revision,
            clientFingerprintSha256: grant.clientFingerprintSha256,
            scopes: grant.scopes, expiresAt: grant.expiresAt,
          }),
          signal: AbortSignal.timeout(10_000),
        });
      if (response.status !== 200 ||
          !response.headers.get("Content-Type")?.toLowerCase()
            .startsWith("application/json")) deny();
      const payload = await boundedJson(response);
      if (payload.ok !== true || payload.discovery_path !== expectedPath ||
          !sameBinding(current, await input.readCurrentNativeBinding())) deny();
      return expectedPath;
    } catch { return deny(); }
  };
}

export function createPersonalMcpP1ResumeHttpClient(input: Readonly<{
  serviceOrigin: string;
  desktopSecret: string;
  readCurrentNativeBinding: () => Promise<PersonalMcpP1NativeBinding>;
  discoveryPathForSlot: (slotId: string) => string;
  onStage?: (stage: "binding" | "grant" | "path" | "request" | "request_retry" | "response" | "receipt" | "binding_recheck") => void;
  fetchImpl?: typeof fetch;
}>): (credential: PersonalMcpCredentialRecord) => Promise<string> {
  const origin = exactLoopbackOrigin(input.serviceOrigin);
  if (!epochPattern.test(input.desktopSecret)) deny();
  return async credential => {
    try {
      input.onStage?.("binding");
      const current = await input.readCurrentNativeBinding();
      input.onStage?.("grant");
      if (credential.profileId !== current.profileId ||
          credential.installationId !== current.installationId ||
          credential.deviceId !== current.deviceId ||
          credential.grant.auth0Subject !== current.auth0Subject ||
          Date.parse(credential.grant.expiresAt) <= Date.now()) deny();
      const expectedPath = input.discoveryPathForSlot(credential.slotId);
      input.onStage?.("path");
      if (typeof expectedPath !== "string" || !expectedPath ||
          expectedPath.length > 1024) deny();
      const requestOptions = (): RequestInit => ({
          method: "POST", credentials: "omit", cache: "no-store",
          redirect: "error", headers: {
            Accept: "application/json", "Content-Type": "application/json",
            "X-Casimir-Desktop-Session": input.desktopSecret,
            Cookie: `helix_session=${current.sessionId}`,
          },
          body: JSON.stringify({
            grantId: credential.grant.grantId,
            profileId: current.profileId, sessionId: current.sessionId,
            auth0Subject: current.auth0Subject,
            installationId: current.installationId,
            slotId: credential.slotId, deviceId: current.deviceId,
            recoveryGeneration: current.recoveryGeneration,
            identityBindingRevision: current.identityBindingRevision,
            clientFingerprintSha256: credential.client.fingerprintSha256,
          }),
          signal: AbortSignal.timeout(15_000),
        });
      const url = new URL("/api/account/personal-mcp/p1-resume", origin);
      input.onStage?.("request");
      let response: Response;
      try { response = await withPersonalMcpP1Deadline(
        (input.fetchImpl ?? personalMcpP1LoopbackFetch)(url, requestOptions()), 16_000); }
      catch {
        input.onStage?.("request_retry");
        response = await withPersonalMcpP1Deadline(
          (input.fetchImpl ?? personalMcpP1LoopbackFetch)(url, requestOptions()), 16_000);
      }
      input.onStage?.("response");
      if (response.status !== 200 ||
          !response.headers.get("Content-Type")?.toLowerCase()
            .startsWith("application/json")) deny();
      const payload = await withPersonalMcpP1Deadline(boundedJson(response), 16_000);
      input.onStage?.("receipt");
      if (payload.ok !== true || payload.discovery_path !== expectedPath) deny();
      input.onStage?.("binding_recheck");
      if (!sameBinding(current, await withPersonalMcpP1Deadline(
        input.readCurrentNativeBinding(), 16_000))) deny();
      return expectedPath;
    } catch { return deny(); }
  };
}

export function createPersonalMcpP1LookupHttpClient(input: Readonly<{
  serviceOrigin: string;
  desktopSecret: string;
  readCurrentNativeBinding: () => Promise<PersonalMcpP1NativeBinding>;
  fetchImpl?: typeof fetch;
}>): (target: PersonalMcpApprovalTarget) => Promise<PersonalMcpCurrentGrant | null> {
  const origin = exactLoopbackOrigin(input.serviceOrigin);
  if (!epochPattern.test(input.desktopSecret)) deny();
  return async target => {
    try {
      personalMcpInitialApprovalTargetRef(target);
      const current = await input.readCurrentNativeBinding();
      if (target.installationId !== current.installationId ||
          target.deviceId !== current.deviceId) deny();
      const response = await (input.fetchImpl ?? personalMcpP1LoopbackFetch)(
        new URL("/api/account/personal-mcp/p1-lookup", origin), {
          method: "POST", credentials: "omit", cache: "no-store",
          redirect: "error", headers: {
            Accept: "application/json", "Content-Type": "application/json",
            "X-Casimir-Desktop-Session": input.desktopSecret,
            Cookie: `helix_session=${current.sessionId}`,
          },
          body: JSON.stringify({
            profileId: current.profileId, sessionId: current.sessionId,
            auth0Subject: current.auth0Subject,
            installationId: current.installationId,
            slotId: target.slotId, deviceId: current.deviceId,
            recoveryGeneration: current.recoveryGeneration,
            identityBindingRevision: current.identityBindingRevision,
            clientFingerprintSha256: target.clientFingerprintSha256,
          }),
          signal: AbortSignal.timeout(10_000),
        });
      if (response.status !== 200 ||
          !response.headers.get("Content-Type")?.toLowerCase()
            .startsWith("application/json")) deny();
      const payload = await boundedJson(response);
      if (payload.ok !== true ||
          !sameBinding(current, await input.readCurrentNativeBinding())) deny();
      if (payload.grant === null) return null;
      const grant = payload.grant as Partial<PersonalMcpCurrentGrant> | undefined;
      if (!grant || grant.status !== "active" ||
          typeof grant.grantId !== "string" ||
          !/^personal_grant_[A-Za-z0-9-]{36,80}$/u.test(grant.grantId) ||
          grant.profileId !== current.profileId ||
          grant.auth0Subject !== current.auth0Subject ||
          grant.installationId !== current.installationId ||
          grant.slotId !== target.slotId || grant.deviceId !== current.deviceId ||
          !Number.isSafeInteger(grant.recoveryGeneration) ||
          (grant.recoveryGeneration ?? -1) < 0 ||
          !Number.isSafeInteger(grant.identityBindingRevision) ||
          (grant.identityBindingRevision ?? -1) < 0 ||
          grant.clientFingerprintSha256 !== target.clientFingerprintSha256 ||
          !Number.isSafeInteger(grant.domainRecoveryGeneration) ||
          !Number.isSafeInteger(grant.domainFactorGeneration) ||
          (grant.domainFactorGeneration ?? 0) < 1 ||
          !Number.isSafeInteger(grant.revision) ||
          !Array.isArray(grant.scopes) ||
          grant.scopes.length !== target.scopes.length ||
          !target.scopes.every((scope, index) => grant.scopes?.[index] === scope) ||
          typeof grant.expiresAt !== "string" ||
          !Number.isFinite(Date.parse(grant.expiresAt)) ||
          Date.parse(grant.expiresAt) <= Date.now()) deny();
      return grant as PersonalMcpCurrentGrant;
    } catch { return deny(); }
  };
}
