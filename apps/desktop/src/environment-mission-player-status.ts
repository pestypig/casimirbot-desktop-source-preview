import { lstatSync, readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import type { HelixOwnerMissionActivityPage } from
  "../../../shared/helix-environment-mission-activity-page";

const STATUS_NAME = "helix-fabric-player-agent.runtime-status.json";
const MAX_BYTES = 4_096;
const MAX_AGE_MS = 1_500;

const statusSchema = z.object({
  schema: z.literal("helix.minecraft.player_local_runtime_status.v1"),
  client_process_id: z.number().int().positive(),
  client_process_started_at: z.string().datetime({ offset: true }),
  action_authority_id: z.string().min(3).max(512),
  producer_epoch_ref: z.string().min(3).max(512),
  ready_for_actions: z.literal(true),
  last_heartbeat_accepted_at: z.string().datetime({ offset: true }),
  active_workflow_id: z.string().nullable(),
  workflow_state: z.string(),
  controls_asserted: z.boolean(),
  emergency_stop_latched: z.literal(false),
  manual_input_detected: z.literal(false),
  controls_released: z.boolean(),
  updated_at: z.string().datetime({ offset: true }),
  credential_included: z.literal(false),
  content_role: z.literal("minecraft_player_local_runtime_status_not_assistant_answer"),
  answer_authority: z.literal(false),
  assistant_answer: z.literal(false),
  terminal_eligible: z.literal(false),
  raw_content_included: z.literal(false),
}).strict();

export type CurrentMinecraftPlayerStatus = Readonly<{
  clientProcessId: number;
  clientProcessStartedAt: string;
}>;

/** A credential-free companion signal, not an OS window attestation or game
 * permission. Only a native owner-profile path may be supplied by the caller.
 * Any stale status, symlink, mismatch or unsafe flag hides the HUD. */
export function readCurrentMinecraftPlayerStatus(input: {
  playerGameDirectory: string | null;
  sessionIdentity: HelixOwnerMissionActivityPage["session_identity"];
  nowMs?: number;
}): CurrentMinecraftPlayerStatus | null {
  if (!input.playerGameDirectory || !path.isAbsolute(input.playerGameDirectory)) return null;
  try {
    const configDirectory = realpathSync(path.join(input.playerGameDirectory, "config"));
    const candidate = path.join(configDirectory, STATUS_NAME);
    const stat = lstatSync(candidate);
    if (!stat.isFile() || stat.isSymbolicLink() || stat.size < 1 || stat.size > MAX_BYTES) return null;
    if (realpathSync(candidate) !== candidate) return null;
    const parsed = statusSchema.safeParse(JSON.parse(readFileSync(candidate, "utf8")));
    if (!parsed.success) return null;
    const status = parsed.data;
    const nowMs = input.nowMs ?? Date.now();
    const age = nowMs - Date.parse(status.updated_at);
    const heartbeatAge = nowMs - Date.parse(status.last_heartbeat_accepted_at);
    if (!Number.isFinite(nowMs) || age < -1_000 || age > MAX_AGE_MS ||
        heartbeatAge < -1_000 || heartbeatAge > 5_000 ||
        status.action_authority_id !== input.sessionIdentity.action_authority_ref ||
        status.producer_epoch_ref !== input.sessionIdentity.producer_epoch_ref) return null;
    return { clientProcessId: status.client_process_id,
      clientProcessStartedAt: status.client_process_started_at };
  } catch { return null; }
}
