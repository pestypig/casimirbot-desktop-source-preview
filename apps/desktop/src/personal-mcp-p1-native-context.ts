import type { PersonalMcpP1NativeBinding } from
  "./personal-mcp-p1-handoff-http";
import { withPersonalMcpP1Deadline } from "./personal-mcp-p1-deadline";
import { personalMcpP1LoopbackFetch } from "./personal-mcp-p1-loopback-fetch";

const deny = (): never => { throw new Error("personal_mcp_p1_context_required"); };
const MAX_RESPONSE_BYTES = 2_048;
const devicePattern = /^desktop_device_[A-Za-z0-9_-]{22}$/u;
const installationPattern = /^desktop_install_[a-f0-9]{32}$/u;
const epochPattern = /^[A-Za-z0-9_-]{43}$/u;
const sessionPattern = /^account_session:[A-Za-z0-9-]{8,128}$/u;
const validId = (value: unknown): value is string =>
  typeof value === "string" && value.length > 0 && value.length <= 320 &&
  !/[\x00-\x1f\x7f]/u.test(value);
const validRevision = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0;

function exactLoopbackOrigin(value: string): URL {
  try {
    const origin = new URL(value);
    if (origin.protocol !== "http:" || origin.hostname !== "127.0.0.1" ||
        !origin.port || origin.pathname !== "/" || origin.search || origin.hash ||
        origin.username || origin.password || origin.origin !== value) deny();
    return origin;
  } catch { return deny(); }
}

export function createPersonalMcpP1NativeDeviceSync(input: Readonly<{
  serviceOrigin: string;
  desktopSecret: string;
  sessionId: string;
  fetchImpl?: typeof fetch;
}>): () => Promise<void> {
  const origin = exactLoopbackOrigin(input.serviceOrigin);
  if (!epochPattern.test(input.desktopSecret) ||
      !sessionPattern.test(input.sessionId)) deny();
  return async () => {
    try {
      const response = await (input.fetchImpl ?? personalMcpP1LoopbackFetch)(
        new URL("/api/account/personal-mcp/p1-context/device-sync", origin), {
          method: "POST", credentials: "omit", cache: "no-store",
          redirect: "error", headers: {
            Accept: "application/json",
            "X-Casimir-Desktop-Session": input.desktopSecret,
            Cookie: `helix_session=${input.sessionId}`,
          }, signal: AbortSignal.timeout(8_000),
        });
      if (response.status !== 200 ||
          !response.headers.get("Content-Type")?.toLowerCase()
            .startsWith("application/json")) deny();
      const body = await readBoundedJson(response);
      if (body.ok !== true) deny();
    } catch { return deny(); }
  };
}

async function readBoundedJson(response: Response): Promise<Record<string, unknown>> {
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

export function createPersonalMcpP1NativeContextReader(input: Readonly<{
  serviceOrigin: string;
  desktopSecret: string;
  profileId: string;
  sessionId: string;
  auth0Subject: string;
  installationId: string;
  deviceId: string;
  serviceEpoch: string;
  onStage?: (stage: "request" | "response" | "body" | "binding") => void;
  fetchImpl?: typeof fetch;
}>): () => Promise<PersonalMcpP1NativeBinding> {
  const origin = exactLoopbackOrigin(input.serviceOrigin);
  if (!validId(input.profileId) || !sessionPattern.test(input.sessionId) ||
      !validId(input.auth0Subject) ||
      !installationPattern.test(input.installationId) ||
      !devicePattern.test(input.deviceId) ||
      !epochPattern.test(input.serviceEpoch) ||
      !epochPattern.test(input.desktopSecret)) deny();
  return async () => {
    try {
      input.onStage?.("request");
      const response = await withPersonalMcpP1Deadline((input.fetchImpl ?? personalMcpP1LoopbackFetch)(
        new URL("/api/account/personal-mcp/p1-context", origin), {
          method: "GET", credentials: "omit", cache: "no-store",
          redirect: "error", headers: {
            Accept: "application/json",
            "X-Casimir-Desktop-Session": input.desktopSecret,
            Cookie: `helix_session=${input.sessionId}`,
          },
          signal: AbortSignal.timeout(12_000),
        }), 13_000);
      input.onStage?.("response");
      if (response.status !== 200 ||
          !response.headers.get("Content-Type")?.toLowerCase()
            .startsWith("application/json")) deny();
      const contentLength = response.headers.get("Content-Length");
      if (contentLength !== null &&
          (!/^\d{1,4}$/u.test(contentLength) ||
           Number(contentLength) > MAX_RESPONSE_BYTES)) deny();
      const body = await withPersonalMcpP1Deadline(readBoundedJson(response), 13_000);
      input.onStage?.("body");
      const recoveryGeneration = body.recovery_generation;
      const identityBindingRevision = body.identity_binding_revision;
      if (body.ok !== true || body.profile_id !== input.profileId ||
          body.session_id !== input.sessionId ||
          body.auth0_subject !== input.auth0Subject ||
          body.device_id !== input.deviceId ||
          body.service_epoch !== input.serviceEpoch ||
          !validRevision(recoveryGeneration) ||
          !validRevision(identityBindingRevision)) return deny();
      input.onStage?.("binding");
      return Object.freeze({
        profileId: input.profileId, sessionId: input.sessionId,
        auth0Subject: input.auth0Subject,
        installationId: input.installationId, deviceId: input.deviceId,
        serviceEpoch: input.serviceEpoch,
        recoveryGeneration, identityBindingRevision,
      });
    } catch { return deny(); }
  };
}
