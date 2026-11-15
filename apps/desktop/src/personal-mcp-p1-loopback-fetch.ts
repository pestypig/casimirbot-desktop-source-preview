import { request } from "node:http";

const MAX_BODY_BYTES = 65_536;

/** The native P1 broker only talks to the installed service on loopback. */
export function personalMcpP1LoopbackFetch(
  url: URL, options: RequestInit = {},
): Promise<Response> {
  if (url.protocol !== "http:" || url.hostname !== "127.0.0.1" ||
      !url.port || url.username || url.password || url.hash)
    return Promise.reject(new Error("personal_mcp_p1_loopback_required"));
  const method = options.method ?? "GET";
  if (method !== "GET" && method !== "POST")
    return Promise.reject(new Error("personal_mcp_p1_method_required"));
  if (options.body !== undefined && typeof options.body !== "string")
    return Promise.reject(new Error("personal_mcp_p1_body_required"));
  const headers = new Headers(options.headers);
  const body = options.body;
  if (body !== undefined) headers.set("Content-Length", String(Buffer.byteLength(body)));
  headers.set("Connection", "close");
  return new Promise<Response>((resolve, reject) => {
    const req = request(url, {
      method, headers: Object.fromEntries(headers.entries()),
      signal: options.signal ?? undefined,
    }, res => {
      const chunks: Buffer[] = [];
      let length = 0;
      res.on("data", (chunk: Buffer) => {
        length += chunk.byteLength;
        if (length > MAX_BODY_BYTES) {
          req.destroy(new Error("personal_mcp_p1_response_too_large"));
          return;
        }
        chunks.push(chunk);
      });
      res.once("error", reject);
      res.once("end", () => {
        try {
          const status = res.statusCode;
          const body = status === 204 || status === 205 || status === 304
            ? null : Buffer.concat(chunks);
          resolve(new Response(body, {
            status,
            headers: Object.fromEntries(Object.entries(res.headers)
              .filter((entry): entry is [string, string] =>
                typeof entry[1] === "string")),
          }));
        } catch (error) { reject(error); }
      });
    });
    req.once("error", reject);
    req.setTimeout(15_000, () => req.destroy(new Error("personal_mcp_p1_timeout")));
    req.end(body);
  });
}

/** Carry the selected owner's existing session to the installed loopback service. */
export function personalMcpP1AuthenticatedLoopbackFetch(
  url: URL, sessionId: string, options: RequestInit = {},
  desktopSessionSecret?: string,
): Promise<Response> {
  const headers = new Headers(options.headers);
  headers.set("Cookie", `helix_session=${sessionId}`);
  if (desktopSessionSecret)
    headers.set("X-Casimir-Desktop-Session", desktopSessionSecret);
  return personalMcpP1LoopbackFetch(url, { ...options, headers });
}
