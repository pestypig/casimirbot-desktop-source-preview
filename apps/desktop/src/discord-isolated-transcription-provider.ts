import { Buffer } from "node:buffer";

const PROVIDER_URL = "https://api.openai.com/v1/audio/transcriptions";
const MODEL = "gpt-transcribe";
const MAX_PCM_BYTES = 12_000 / 20 * 960 * 2 * 2;
const MAX_RESPONSE_BYTES = 16 * 1024;
const PROVIDER_TIMEOUT_MS = 25_000;

export const validWav = (wav: Buffer): boolean =>
  Buffer.isBuffer(wav) && wav.length >= 44 + 3 * 3_840 &&
  wav.length <= 44 + MAX_PCM_BYTES &&
  wav.toString("ascii", 0, 4) === "RIFF" &&
  wav.readUInt32LE(4) === wav.length - 8 &&
  wav.toString("ascii", 8, 16) === "WAVEfmt " &&
  wav.readUInt32LE(16) === 16 && wav.readUInt16LE(20) === 1 &&
  wav.readUInt16LE(22) === 2 && wav.readUInt32LE(24) === 48_000 &&
  wav.readUInt32LE(28) === 48_000 * 4 &&
  wav.readUInt16LE(32) === 4 && wav.readUInt16LE(34) === 16 &&
  wav.toString("ascii", 36, 40) === "data" &&
  wav.readUInt32LE(40) === wav.length - 44 &&
  (wav.length - 44) % 3_840 === 0;

const boundedResponse = async (response: Response): Promise<unknown> => {
  if (!response.body) throw new Error("isolated_stt_provider_response_unavailable");
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  try {
    while (true) {
      const next = await reader.read();
      if (next.done) break;
      bytes += next.value.byteLength;
      if (bytes > MAX_RESPONSE_BYTES) {
        await reader.cancel().catch(() => undefined);
        throw new Error("isolated_stt_provider_response_oversize");
      }
      chunks.push(next.value);
    }
  } finally { reader.releaseLock(); }
  const joined = new Uint8Array(bytes);
  let offset = 0;
  for (const chunk of chunks) { joined.set(chunk, offset); offset += chunk.length; }
  try { return JSON.parse(new TextDecoder().decode(joined)) as unknown; }
  catch { throw new Error("isolated_stt_provider_response_invalid"); }
};

/** Called only inside the native EXE credential broker after the separate
 * owner-funded allowance and exact worker segment have been verified. The
 * hosted Discord worker must never receive this key. */
export async function transcribeOwnerLocalDiscordWav(input: Readonly<{
  wav: Buffer;
  apiKey: string;
  fetchImpl?: typeof fetch;
}>): Promise<string> {
  if (!validWav(input.wav)) throw new Error("isolated_stt_wav_invalid");
  const apiKey = input.apiKey.trim();
  if (!apiKey || /[\r\n]/u.test(apiKey))
    throw new Error("isolated_stt_provider_key_unavailable");
  const form = new FormData();
  form.set("model", MODEL);
  form.set("response_format", "json");
  form.set("file", new Blob([Uint8Array.from(input.wav)], { type: "audio/wav" }),
    "speaker-segment.wav");
  let response: Response;
  try {
    response = await (input.fetchImpl ?? fetch)(PROVIDER_URL, {
      method: "POST", headers: { Authorization: `Bearer ${apiKey}` },
      body: form, signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
    });
  } catch { throw new Error("isolated_stt_provider_network_error"); }
  if (!response.ok) throw new Error(`isolated_stt_provider_http_${response.status}`);
  const body = await boundedResponse(response) as { text?: unknown };
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  if (!text || text.length > 4_000)
    throw new Error("isolated_stt_provider_text_invalid");
  return text;
}
