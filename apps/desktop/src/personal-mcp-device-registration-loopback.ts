import crypto from "node:crypto";
import { createServer, type IncomingMessage, type Server } from "node:http";
import { PersonalMcpInstallationKeyStore } from
  "./personal-mcp-installation-key-store";
import { preparePersonalMcpDeviceRegistration,
  signPersonalMcpDeviceRegistration } from
  "./personal-mcp-device-registration-proof";

const SITE_ORIGIN = "https://casimirbot.com";
const MAX_BODY_BYTES = 2_048;
const LEASE_MS = 10 * 60_000;
const PROOF_FIELDS = ["auth0_subject", "device_id", "domain_profile_id",
  "domain_service_epoch", "domain_session_binding_sha256",
  "installation_id", "intent_id", "nonce", "state"].join(",");
const deny = (): never => {
  throw new Error("personal_mcp_device_registration_loopback_required");
};
const requiredString = (value: unknown): string =>
  typeof value === "string" ? value : deny();

async function readBody(request: IncomingMessage): Promise<Record<string, unknown>> {
  let length = 0;
  const chunks: Buffer[] = [];
  for await (const chunk of request) {
    const bytes = Buffer.from(chunk as Uint8Array);
    length += bytes.length;
    if (length > MAX_BODY_BYTES) deny();
    chunks.push(bytes);
  }
  const parsed = JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) deny();
  return parsed as Record<string, unknown>;
}

export type PersonalMcpDeviceRegistrationLoopbackLease = Readonly<{
  launchUrl: string;
  close: () => Promise<void>;
}>;

export async function startPersonalMcpDeviceRegistrationLoopback(input: Readonly<{
  store: PersonalMcpInstallationKeyStore;
  siteOrigin?: string;
  now?: () => number;
}>): Promise<PersonalMcpDeviceRegistrationLoopbackLease> {
  const siteOrigin = input.siteOrigin ?? SITE_ORIGIN;
  const site = new URL(siteOrigin);
  if (site.protocol !== "https:" || siteOrigin !== site.origin ||
      site.username || site.password) deny();
  const prepared = await preparePersonalMcpDeviceRegistration(input.store);
  const state = crypto.randomBytes(32).toString("base64url");
  const expiresAt = (input.now ?? Date.now)() + LEASE_MS;
  let used = false;
  let closed = false;
  let timer: NodeJS.Timeout | null = null;
  let server: Server;
  let port = 0;
  const close = async (): Promise<void> => {
    if (closed) return;
    closed = true;
    if (timer) clearTimeout(timer);
    if (server.listening) {
      await new Promise<void>(resolve => {
        server.close(() => resolve());
        server.closeAllConnections();
      });
    }
  };
  server = createServer((request, response) => {
    const origin = request.headers.origin;
    response.setHeader("Cache-Control", "no-store");
    response.setHeader("Referrer-Policy", "no-referrer");
    response.setHeader("X-Content-Type-Options", "nosniff");
    if (origin === siteOrigin) {
      response.setHeader("Access-Control-Allow-Origin", siteOrigin);
      response.setHeader("Vary", "Origin");
    }
    if (request.headers.host !== `127.0.0.1:${port}` ||
        request.url !== "/proof" || origin !== siteOrigin ||
        closed || used || (input.now ?? Date.now)() >= expiresAt) {
      response.writeHead(403).end();
      return;
    }
    if (request.method === "OPTIONS" &&
        request.headers["access-control-request-method"] === "POST" &&
        request.headers["access-control-request-headers"]?.toLowerCase() ===
          "content-type") {
      response.setHeader("Access-Control-Allow-Methods", "POST");
      response.setHeader("Access-Control-Allow-Headers", "Content-Type");
      response.setHeader("Access-Control-Allow-Private-Network", "true");
      response.writeHead(204).end();
      return;
    }
    if (request.method !== "POST" ||
        !request.headers["content-type"]?.startsWith("application/json") ||
        request.headers.cookie || request.headers.authorization) {
      response.writeHead(403).end();
      return;
    }
    used = true;
    void (async () => {
      try {
        const body = await readBody(request);
        if (Object.keys(body).sort().join(",") !== PROOF_FIELDS ||
            body.state !== state ||
            body.auth0_subject !== input.store.context.auth0Subject ||
            body.installation_id !== prepared.installationId ||
            body.device_id !== prepared.deviceId) deny();
        const signature = await signPersonalMcpDeviceRegistration({
          store: input.store,
          intentId: requiredString(body.intent_id),
          nonce: requiredString(body.nonce),
          domainProfileId: requiredString(body.domain_profile_id),
          domainSessionBindingSha256:
            requiredString(body.domain_session_binding_sha256),
          auth0Subject: requiredString(body.auth0_subject),
          installationId: requiredString(body.installation_id),
          deviceId: requiredString(body.device_id),
          domainServiceEpoch: requiredString(body.domain_service_epoch),
        });
        response.setHeader("Content-Type", "application/json; charset=utf-8");
        response.writeHead(200).end(JSON.stringify({ ok: true, signature }));
      } catch {
        response.writeHead(403).end();
      } finally {
        setTimeout(() => { void close(); }, 100).unref();
      }
    })();
  });
  try {
    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", () => {
        server.off("error", reject);
        resolve();
      });
    });
    const address = server.address();
    if (!address || typeof address === "string") return deny();
    port = address.port;
    const launch = new URL("/account/device-register", siteOrigin);
    const fragment = new URLSearchParams({
      port: String(port), state,
      installation_id: prepared.installationId,
      device_id: prepared.deviceId,
      auth0_subject: input.store.context.auth0Subject,
      public_jwk: JSON.stringify(prepared.publicJwk),
    });
    launch.hash = fragment.toString();
    if (launch.toString().length > 2_048) deny();
    timer = setTimeout(() => { void close(); }, LEASE_MS);
    timer.unref();
    return Object.freeze({ launchUrl: launch.toString(), close });
  } catch {
    await close();
    return deny();
  }
}
