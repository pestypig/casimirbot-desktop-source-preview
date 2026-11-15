import crypto from "node:crypto";
import { personalMcpVoiceOperationSchema,
  personalMcpVoiceResultSchemas,
  type PersonalMcpVoiceProof } from
  "../../../shared/personal-mcp-voice-contract";
import { signPersonalMcpVoiceRequest } from
  "../../../server/services/discord/personal-mcp-voice-proof";
import type { PersonalMcpInstallationKeyContext,
  PersonalMcpInstallationKeyStore } from "./personal-mcp-installation-key-store";

const endpoint = "https://casimirbot.com/api/personal-mcp/voice/control";
const deny = (): never => { throw new Error("personal_mcp_voice_native_required"); };
const MAX_RESPONSE_BYTES = 16_384;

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
    const value = JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
    if (!value || typeof value !== "object" || Array.isArray(value)) deny();
    return value as Record<string, unknown>;
  } finally { await reader.cancel().catch(() => undefined);
    reader.releaseLock(); }
}

export function createPersonalMcpVoiceClient(input: Readonly<{
  context: PersonalMcpInstallationKeyContext;
  keyStore: Pick<PersonalMcpInstallationKeyStore, "read">;
  assertOwner: () => Promise<void>;
  assertDevice: () => Promise<void>;
  assertContract: (operation: PersonalMcpVoiceProof["operation"])
    => Promise<void>;
  fetchImpl?: typeof fetch;
  now?: () => Date;
  onDiagnostic?: (stage: string) => void;
}>) {
  return async (value: unknown): Promise<Record<string, unknown>> => {
    const parsed = personalMcpVoiceOperationSchema.safeParse(value);
    if (!parsed.success) return deny();
    const operation = parsed.data!;
    let stage = "owner_initial";
    try {
      await input.assertOwner();
      stage = "device_initial";
      await input.assertDevice();
      stage = "contract_initial";
      await input.assertContract(operation);
      stage = "key_read";
      const key = (await input.keyStore.read()) ?? deny();
      stage = "request_sign";
      const signed = signPersonalMcpVoiceRequest({
        installationKey: key.privateKey,
        proof: {
          schema: "casimirbot.personal_mcp_voice_control.v1",
          target: { auth0_subject: input.context.auth0Subject,
            installation_id: input.context.installationId,
            device_id: input.context.deviceId },
          operation,
          signed_at: (input.now ?? (() => new Date()))().toISOString(),
          nonce: crypto.randomBytes(32).toString("base64url"),
        },
      });
      stage = "owner_final";
      await input.assertOwner();
      stage = "device_final";
      await input.assertDevice();
      stage = "contract_final";
      await input.assertContract(operation);
      stage = "domain_fetch";
      const response = await (input.fetchImpl ?? fetch)(endpoint, {
        method: "POST", credentials: "omit", cache: "no-store",
        redirect: "error", headers: { Accept: "application/json",
          "Content-Type": "application/json" },
        body: JSON.stringify(signed), signal: AbortSignal.timeout(20_000),
      });
      stage = response.status === 200 ? "response_200" :
        response.status === 403 ? "response_403" :
        response.status === 404 ? "response_404" :
        response.status === 503 ? "response_503" : "response_other";
      if (!response.headers.get("Content-Type")?.toLowerCase()
        .startsWith("application/json")) deny();
      const length = response.headers.get("Content-Length");
      if (length !== null && (!/^\d{1,5}$/u.test(length) ||
          Number(length) > MAX_RESPONSE_BYTES)) deny();
      const body = await boundedJson(response);
      stage = "owner_response";
      await input.assertOwner();
      stage = "device_response";
      await input.assertDevice();
      stage = response.status === 200 ? "result_shape" : stage;
      if (response.status !== 200 || body.ok !== true ||
          body.schema !== "casimirbot.personal_mcp_voice_control_response.v1" ||
          body.operation !== operation.kind ||
          !personalMcpVoiceResultSchemas[operation.kind]
            .safeParse(body.result).success) deny();
      return { schema: body.schema, ok: true, operation: operation.kind,
        result: personalMcpVoiceResultSchemas[operation.kind]
          .parse(body.result) };
    } catch {
      try { input.onDiagnostic?.(stage); } catch { /* Diagnostics are advisory. */ }
      return deny();
    }
  };
}
