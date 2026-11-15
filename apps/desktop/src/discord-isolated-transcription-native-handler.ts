import { Buffer } from "node:buffer";
import { DESKTOP_AUTH0_ROOM_CONTROL_PATH,
  DESKTOP_AUTH0_ISOLATED_STT_PUBLISH_PATH } from
  "../../../shared/desktop-auth0-account-link";
import { DiscordIsolatedTranscriptionAdmission,
  type NativeIsolatedSpeechReceipt, type NativeIsolatedOutcome } from
  "./discord-isolated-transcription-admission";

type Owner = Readonly<{ profileId: string; sessionId: string;
  accountType: "developer" | "user" }>;
type Request = Readonly<{ receipt: NativeIsolatedSpeechReceipt; wav: Uint8Array }>;
type Dependencies = Readonly<{
  readOwner(): Promise<Owner | null>;
  keyForProfile(profileId: string, developer: boolean): string | null;
  postLocal(path: string, body: unknown, owner: Owner): Promise<unknown>;
  transcribe?: ConstructorParameters<typeof DiscordIsolatedTranscriptionAdmission>[0]["transcribe"];
}>;

/** The renderer can submit a bounded isolated segment, but receives only an
 * outcome. Owner keys and recognized words never return over Electron IPC. */
export function createDiscordIsolatedTranscriptionNativeHandler(
  dependencies: Dependencies,
): (request: unknown) => Promise<NativeIsolatedOutcome | "unavailable"> {
  const sameOwner = async (expected: Owner): Promise<boolean> => {
    const current = await dependencies.readOwner().catch(() => null);
    return current?.profileId === expected.profileId &&
      current.sessionId === expected.sessionId &&
      current.accountType === expected.accountType;
  };
  let admission: DiscordIsolatedTranscriptionAdmission | null = null;
  let owner: Owner | null = null;
  return async (raw: unknown) => {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return "unavailable";
    const request = raw as Partial<Request>;
    if (!request.receipt || typeof request.receipt !== "object" ||
        !(request.wav instanceof Uint8Array) ||
        request.wav.byteLength < 44 + 3 * 3_840 ||
        request.wav.byteLength > 44 + 2_304_000)
      return "unavailable";
    const initial = await dependencies.readOwner().catch(() => null);
    if (!initial) return "unavailable";
    if (!owner || owner.profileId !== initial.profileId ||
        owner.sessionId !== initial.sessionId ||
        owner.accountType !== initial.accountType) {
      owner = initial;
      admission = new DiscordIsolatedTranscriptionAdmission({
        current: async receipt => {
          if (!await sameOwner(initial)) return false;
          const result = await dependencies.postLocal(DESKTOP_AUTH0_ROOM_CONTROL_PATH,
            { operation: "discord_isolated_stt_current", room_id: receipt.roomId,
              request: { allowance_id: receipt.allowanceId,
                reservation: reservation(receipt) } }, initial);
          return isBooleanReceipt(result, "current",
            "helix.native_discord_isolated_stt_current.v1");
        },
        claimDispatch: async receipt => {
          if (!await sameOwner(initial)) return false;
          const result = await dependencies.postLocal(DESKTOP_AUTH0_ROOM_CONTROL_PATH,
            { operation: "discord_isolated_stt_dispatch_claim", room_id: receipt.roomId,
              request: { allowance_id: receipt.allowanceId,
                reservation: reservation(receipt) } }, initial);
          return isBooleanReceipt(result, "claimed",
            "helix.native_discord_isolated_stt_dispatch_claim.v1");
        },
        resolveOwnerKey: async () => await sameOwner(initial)
          ? dependencies.keyForProfile(initial.profileId,
              initial.accountType === "developer") : null,
        publish: async result => {
          if (!await sameOwner(initial)) return false;
          const response = await dependencies.postLocal(
            DESKTOP_AUTH0_ISOLATED_STT_PUBLISH_PATH, {
              room_id: result.roomId,
              request: { allowance_id: result.allowanceId,
                reservation: reservation(result) },
              model: result.model, text: result.text,
              audio_sha256: result.audioSha256,
            }, initial);
          return Boolean(response && typeof response === "object" &&
            (response as Record<string, unknown>).schema ===
              "helix.native_discord_isolated_stt_delivery.v1" &&
            (response as Record<string, unknown>).ok === true &&
            (response as Record<string, unknown>).outcome === "queued");
        },
        transcribe: dependencies.transcribe,
      });
    }
    const wav = Buffer.from(request.wav);
    try { return await admission!.run(request.receipt as NativeIsolatedSpeechReceipt, wav); }
    finally { request.wav.fill(0); }
  };
}

const reservation = (receipt: NativeIsolatedSpeechReceipt) => ({
  roomId: receipt.roomId, invitationId: receipt.invitationId,
  workerId: receipt.workerId, realtimeSessionId: receipt.realtimeSessionId,
  providerCallRef: receipt.providerCallRef,
  discordUserId: receipt.discordUserId, segmentId: receipt.segmentId,
  reservationId: receipt.reservationId,
  expiresAtMs: receipt.reservationExpiresAtMs, newlyReserved: true,
});

const isBooleanReceipt = (result: unknown, field: "current" | "claimed",
  schema: string): boolean => Boolean(result && typeof result === "object" &&
    (result as Record<string, unknown>).schema === schema &&
    (result as Record<string, unknown>)[field] === true);
