import http from "node:http";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { localMusicRequestSchema } from "../../../../shared/noisegen-local-provider";

const requestSchema = z.object({ profileId: z.string().min(1).max(320),
  deviceId: z.string().min(1).max(160), installationId: z.string().min(1).max(160),
  bindingId: z.string().min(1).max(320), epoch: z.number().int().positive(),
  request: localMusicRequestSchema }).strict();
export async function startMusicBroker(dispatch: (value: z.infer<typeof requestSchema>) => Promise<unknown>) {
  const token = randomBytes(32).toString("base64url");
  const server = http.createServer(async (req, res) => {
    const supplied = req.headers.authorization?.replace(/^Bearer /, "") ?? "";
    if (req.method !== "POST" || req.url !== "/call" || req.headers.origin ||
        !/^[A-Za-z0-9_-]{43}$/.test(supplied) || !timingSafeEqual(Buffer.from(supplied), Buffer.from(token))) {
      res.writeHead(403).end(); return;
    }
    try {
      const chunks: Buffer[] = []; let size = 0;
      for await (const chunk of req) { size += chunk.length; if (size > 20_000) throw Error("invalid_request"); chunks.push(Buffer.from(chunk)); }
      const value = requestSchema.parse(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      const result = await dispatch(value);
      res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      res.end(JSON.stringify({ ok: true, result }));
    } catch (error: any) { res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: false, error: /^[a-z_]{1,70}$/.test(error.message) ? error.message : "request_denied" })); }
  });
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  const address = server.address() as { port: number };
  return { origin: `http://127.0.0.1:${address.port}`, token,
    close: () => new Promise<void>(resolve => server.close(() => resolve())) };
}
