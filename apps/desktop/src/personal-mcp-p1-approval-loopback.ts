import crypto from "node:crypto";
import { createServer, type IncomingMessage, type Server } from "node:http";
import { personalMcpInitialApprovalTargetRef,
  type PersonalMcpApprovalTarget } from
  "../../../server/services/helix-account/personal-mcp-target-ref";

const SITE_ORIGIN = "https://casimirbot.com";
const LEASE_MS = 10 * 60_000;
const MAX_BODY_BYTES = 1_024;
const RECEIPT_PATTERN = /^stepup_[A-Za-z0-9_-]{43}$/u;
const deny = (): never => { throw new Error("personal_mcp_p1_approval_loopback_required"); };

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

export type PersonalMcpP1ApprovalLoopbackLease = Readonly<{
  launchUrl: string;
  close: () => Promise<void>;
}>;

export async function startPersonalMcpP1ApprovalLoopback(input: Readonly<{
  auth0Subject: string;
  target: PersonalMcpApprovalTarget;
  onReceipt: (receiptToken: string, target: PersonalMcpApprovalTarget) => Promise<void>;
  siteOrigin?: string;
  now?: () => number;
}>): Promise<PersonalMcpP1ApprovalLoopbackLease> {
  const siteOrigin = input.siteOrigin ?? SITE_ORIGIN;
  const site = new URL(siteOrigin);
  if (site.protocol !== "https:" || siteOrigin !== site.origin ||
      site.username || site.password ||
      typeof input.auth0Subject !== "string" ||
      input.auth0Subject.length < 1 || input.auth0Subject.length > 256 ||
      /[\x00-\x1f\x7f]/u.test(input.auth0Subject)) deny();
  personalMcpInitialApprovalTargetRef(input.target);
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
        origin !== siteOrigin || closed ||
        (input.now ?? Date.now)() >= expiresAt ||
        request.headers.cookie || request.headers.authorization) {
      response.writeHead(403).end();
      return;
    }
    if (request.method === "OPTIONS" &&
        (request.headers["access-control-request-method"] === "GET" ||
         request.headers["access-control-request-method"] === "POST") &&
        (!request.headers["access-control-request-headers"] ||
         request.headers["access-control-request-headers"]?.toLowerCase() ===
           "content-type")) {
      response.setHeader("Access-Control-Allow-Methods", "GET, POST");
      response.setHeader("Access-Control-Allow-Headers", "Content-Type");
      response.setHeader("Access-Control-Allow-Private-Network", "true");
      response.writeHead(204).end();
      return;
    }
    if (request.method === "GET" && !used &&
        request.url === `/setup?state=${state}`) {
      response.setHeader("Content-Type", "application/json; charset=utf-8");
      response.writeHead(200).end(JSON.stringify({ ok: true,
        auth0_subject: input.auth0Subject,
        installation_id: input.target.installationId,
        device_id: input.target.deviceId,
        slot_id: input.target.slotId,
        client_fingerprint_sha256: input.target.clientFingerprintSha256,
        scopes: input.target.scopes }));
      return;
    }
    if (request.method !== "POST" || request.url !== "/receipt" || used ||
        !request.headers["content-type"]?.startsWith("application/json")) {
      response.writeHead(403).end();
      return;
    }
    used = true;
    void (async () => {
      try {
        const body = await readBody(request);
        const receiptToken = body.receipt_token;
        if (Object.keys(body).sort().join(",") !== "receipt_token,state" ||
            body.state !== state ||
            typeof receiptToken !== "string" ||
            !RECEIPT_PATTERN.test(receiptToken)) return deny();
        await input.onReceipt(receiptToken, input.target);
        response.setHeader("Content-Type", "application/json; charset=utf-8");
        response.writeHead(200).end(JSON.stringify({ ok: true }));
      } catch { response.writeHead(403).end(); }
      finally { setTimeout(() => { void close(); }, 100).unref(); }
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
    const launch = new URL("/account/p1-approve", siteOrigin);
    launch.hash = new URLSearchParams({ port: String(port), state }).toString();
    timer = setTimeout(() => { void close(); }, LEASE_MS);
    timer.unref();
    return Object.freeze({ launchUrl: launch.toString(), close });
  } catch { await close(); return deny(); }
}
