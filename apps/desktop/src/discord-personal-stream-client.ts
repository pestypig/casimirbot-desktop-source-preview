import crypto from "node:crypto";
import { z } from "zod";
import { discordPersonalSessionIdSchema } from
  "../../../shared/discord-stream-selection";
import { discordPersonalStreamOperationSchema } from
  "../../../shared/discord-personal-stream-control";
import { signDiscordPersonalStreamRequest } from
  "../../../server/services/discord/discord-personal-stream-proof";
import type { PersonalMcpInstallationKeyContext,
  PersonalMcpInstallationKeyStore } from "./personal-mcp-installation-key-store";

const endpoint = "https://casimirbot.com/api/discord-personal-stream/control";
const MAX_RESPONSE_BYTES = 16_384;
const requestSchema = z.object({
  session_id: discordPersonalSessionIdSchema.nullable(),
  operation: discordPersonalStreamOperationSchema,
}).strict().refine(value => (value.operation.kind === "list") ===
  (value.session_id === null));
const deny = (): never => { throw new Error("discord_personal_stream_native_required"); };

async function boundedJson(response: Response): Promise<Record<string, unknown>> {
  if (!response.body) return deny();
  const reader = response.body.getReader();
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
    await reader.cancel().catch(() => undefined);
    return deny();
  } finally { reader.releaseLock(); }
}

export function createDiscordPersonalStreamClient(input: Readonly<{
  context: PersonalMcpInstallationKeyContext;
  keyStore: Pick<PersonalMcpInstallationKeyStore, "read">;
  assertOwner: () => Promise<void>;
  assertDevice: () => Promise<void>;
  hasLocalGrant: (sourceRef: string) => boolean | Promise<boolean>;
  fetchImpl?: typeof fetch;
  now?: () => Date;
}>) {
  return async (value: unknown): Promise<Record<string, unknown>> => {
    const parsed = requestSchema.safeParse(value);
    if (!parsed.success) return deny();
    const request = parsed.data!;
    const checkGrants = async () => {
      const operation = request.operation;
      const sources = operation.kind === "grant"
        ? operation.request.granted ? [operation.request.source_ref] : []
        : operation.kind === "select" ? operation.request.selection.source_refs
        : operation.kind === "publish" ? [operation.request.source_ref] : [];
      for (const ref of sources) {
        if (!(await input.hasLocalGrant(ref))) deny();
      }
    };
    try {
      await input.assertOwner();
      await input.assertDevice();
      await checkGrants();
      const key = (await input.keyStore.read()) ?? deny();
      const signed = signDiscordPersonalStreamRequest({
        installationKey: key.privateKey,
        proof: {
          schema: "casimirbot.discord_personal_stream_control.v1",
          target: { auth0_subject: input.context.auth0Subject,
            installation_id: input.context.installationId,
            device_id: input.context.deviceId },
          session_id: request.session_id, operation: request.operation,
          signed_at: (input.now ?? (() => new Date()))().toISOString(),
          nonce: crypto.randomBytes(32).toString("base64url"),
        },
      });
      await input.assertOwner();
      await input.assertDevice();
      await checkGrants();
      const response = await (input.fetchImpl ?? fetch)(endpoint, {
        method: "POST", credentials: "omit", cache: "no-store",
        redirect: "error", headers: { Accept: "application/json",
          "Content-Type": "application/json" },
        body: JSON.stringify(signed), signal: AbortSignal.timeout(20_000),
      });
      if (!response.headers.get("Content-Type")?.toLowerCase()
        .startsWith("application/json")) deny();
      const contentLength = response.headers.get("Content-Length");
      if (contentLength !== null && (!/^\d{1,5}$/u.test(contentLength) ||
          Number(contentLength) > MAX_RESPONSE_BYTES)) deny();
      const body = await boundedJson(response);
      await input.assertOwner();
      await input.assertDevice();
      await checkGrants();
      if (response.status !== 200 || body.ok !== true ||
          body.schema !== "casimirbot.discord_personal_stream_control_response.v1" ||
          body.operation !== request.operation.kind || !("result" in body)) deny();
      return body;
    } catch { return deny(); }
  };
}
