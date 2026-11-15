import crypto from "node:crypto";
import { Buffer } from "node:buffer";
import { transcribeOwnerLocalDiscordWav, validWav } from
  "./discord-isolated-transcription-provider.js";

export type NativeIsolatedSpeechReceipt = Readonly<{
  roomId: string; invitationId: string; workerId: string;
  realtimeSessionId: string; providerCallRef: string;
  discordUserId: string; segmentId: string;
  allowanceId: string; reservationId: string; reservationExpiresAtMs: number;
  startedAtMs: number; endedAtMs: number;
}>;

export type NativeIsolatedTranscript = Readonly<NativeIsolatedSpeechReceipt & {
  model: "gpt-transcribe"; text: string; audioSha256: string;
}>;

export type NativeIsolatedOutcome = "invalid" | "replay" | "stale" |
  "claim_denied" | "key_unavailable" | "provider_failed" | "queued" |
  "publish_denied";

const validReceipt = (receipt: NativeIsolatedSpeechReceipt, wav: Buffer): boolean => {
  if (!validWav(wav) ||
      !/^shared_realtime_room:[0-9a-f-]{36}$/u.test(receipt.roomId) ||
      !/^discord_voice:[0-9a-f-]{36}$/u.test(receipt.invitationId) ||
      !/^[a-zA-Z0-9:_-]{8,128}$/u.test(receipt.workerId) ||
      !/^\d{15,22}$/u.test(receipt.discordUserId) ||
      !/^segment:[0-9a-f]{64}$/u.test(receipt.segmentId) ||
      !/^stt_allowance:[0-9a-f-]{36}$/u.test(receipt.allowanceId) ||
      receipt.reservationId !==
        `stt-reservation:${receipt.segmentId.slice(8)}` ||
      !receipt.realtimeSessionId || receipt.realtimeSessionId.length > 200 ||
      !receipt.providerCallRef || receipt.providerCallRef.length > 200 ||
      !Number.isSafeInteger(receipt.startedAtMs) || receipt.startedAtMs < 0 ||
      !Number.isSafeInteger(receipt.endedAtMs) ||
      receipt.endedAtMs < receipt.startedAtMs ||
      !Number.isSafeInteger(receipt.reservationExpiresAtMs) ||
      receipt.reservationExpiresAtMs <= 0) return false;
  const pcm = wav.subarray(44);
  const digest = crypto.createHash("sha256")
    .update("casimir.discord.isolated.speech.v1\n")
    .update(JSON.stringify([receipt.roomId, receipt.invitationId,
      receipt.workerId, receipt.realtimeSessionId,
      receipt.providerCallRef, receipt.discordUserId,
      receipt.startedAtMs, receipt.endedAtMs]))
    .update(pcm).digest("hex");
  return receipt.segmentId === `segment:${digest}`;
};

/** Native-only, single-dispatch boundary. The caller must provide a hosted
 * current check bound to the owner's active account, room, bridge, consent,
 * allowance and exact reservation. The native credential never reaches the
 * renderer, worker or hosted service. This class is not connected to IPC yet. */
export class DiscordIsolatedTranscriptionAdmission {
  private readonly used = new Map<string, number>();

  constructor(private readonly dependencies: Readonly<{
    current(receipt: NativeIsolatedSpeechReceipt): Promise<boolean>;
    /** Durable, one-way hosted claim for this exact reservation. */
    claimDispatch(receipt: NativeIsolatedSpeechReceipt): Promise<boolean>;
    resolveOwnerKey(receipt: NativeIsolatedSpeechReceipt): Promise<string | null>;
    /** Must call the native-only local room delivery route, which claims
     * publication once and rechecks the exact GPT Live session before send. */
    publish(result: NativeIsolatedTranscript): Promise<boolean>;
    transcribe?: typeof transcribeOwnerLocalDiscordWav;
    now?: () => number;
  }>) {}

  async run(receipt: NativeIsolatedSpeechReceipt,
    wav: Buffer): Promise<NativeIsolatedOutcome> {
    const now = this.dependencies.now ?? Date.now;
    if (!Buffer.isBuffer(wav)) return "invalid";
    try {
      if (!receipt || typeof receipt !== "object" ||
          !validReceipt(receipt, wav)) return "invalid";
      for (const [id, until] of this.used)
        if (until <= now()) this.used.delete(id);
      if (this.used.has(receipt.reservationId)) return "replay";
      if (this.used.size >= 1_024) return "replay";
      // Consume before any asynchronous authority or provider operation.
      // Unknown provider outcomes cannot dispatch this segment twice.
      this.used.set(receipt.reservationId, now() + 300_000);
      if (!await this.dependencies.current(receipt).catch(() => false)) return "stale";
      if (!await this.dependencies.claimDispatch(receipt).catch(() => false))
        return "claim_denied";
      if (!await this.dependencies.current(receipt).catch(() => false)) return "stale";
      const key = await this.dependencies.resolveOwnerKey(receipt).catch(() => null);
      if (!key) return "key_unavailable";
      if (!await this.dependencies.current(receipt).catch(() => false)) return "stale";
      let text: string;
      try { text = await (this.dependencies.transcribe ??
        transcribeOwnerLocalDiscordWav)({ wav, apiKey: key }); }
      catch { return "provider_failed"; }
      text = text.trim();
      if (!text || text.length > 4_000) return "provider_failed";
      if (!await this.dependencies.current(receipt).catch(() => false)) return "stale";
      const result: NativeIsolatedTranscript = {
        roomId: receipt.roomId, invitationId: receipt.invitationId,
        workerId: receipt.workerId,
        realtimeSessionId: receipt.realtimeSessionId,
        providerCallRef: receipt.providerCallRef,
        discordUserId: receipt.discordUserId, segmentId: receipt.segmentId,
        allowanceId: receipt.allowanceId,
        reservationId: receipt.reservationId,
        reservationExpiresAtMs: receipt.reservationExpiresAtMs,
        startedAtMs: receipt.startedAtMs, endedAtMs: receipt.endedAtMs,
        model: "gpt-transcribe", text,
        audioSha256: crypto.createHash("sha256").update(wav).digest("hex") };
      return await this.dependencies.publish(result).catch(() => false)
        ? "queued" : "publish_denied";
    } finally {
      wav.fill(0);
    }
  }
}
