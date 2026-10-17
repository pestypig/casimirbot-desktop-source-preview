import { isDeepStrictEqual } from "node:util";
import { z } from "zod";
import { helixOwnerMissionActivityPageSchema,
  type HelixOwnerMissionActivityPage } from
  "../../../shared/helix-environment-mission-activity-page";
import { helixEnvironmentMissionNativeHudFrameSchema,
  HELIX_ENVIRONMENT_MISSION_NATIVE_HUD_FRAME_SCHEMA,
  type HelixEnvironmentMissionNativeHudFrame } from
  "../../../shared/helix-environment-mission-native-hud";
import type { HelixEnvironmentMissionActivityProjection } from
  "../../../shared/helix-environment-mission-activity-projection";
import type { CurrentMinecraftPlayerStatus } from "./environment-mission-player-status";

type SessionIdentity = HelixOwnerMissionActivityPage["session_identity"];
export type OwnerMissionHudSnapshot = Readonly<{
  sessionIdentity: SessionIdentity;
  projections: readonly HelixEnvironmentMissionActivityProjection[];
}>;
export type OwnerMissionPageReader = (cursor: string | null) => Promise<unknown>;
export const ownerMissionHudSelectionSchema = z.object({
  roomId: z.string().regex(/^[a-zA-Z0-9:._/-]{1,320}$/u),
  missionId: z.string().trim().min(1).max(320),
  missionRevision: z.number().int().positive(),
  bindingEpoch: z.number().int().positive(),
  runId: z.string().trim().min(1).max(512),
}).strict();
export type OwnerMissionHudSelection = z.infer<typeof ownerMissionHudSelectionSchema>;
const MAX_PAGES_PER_REFRESH = 4;
const FULL_REVALIDATION_MS = 5_000;

/** Reads only server-verified owner pages. No browser-supplied projection or
 * identity can enter the native HUD. A changed mission/epoch clears the feed. */
export class OwnerMissionHudFeed {
  private cursor: string | null = null;
  private identity: SessionIdentity | null = null;
  private events = new Map<string, HelixEnvironmentMissionActivityProjection>();
  private complete = false;
  private lastFullReadAt: number | null = null;

  constructor(private readonly selection: OwnerMissionHudSelection,
    private readonly readPage: OwnerMissionPageReader,
    private readonly now: () => number = Date.now) {}

  async refresh(): Promise<OwnerMissionHudSnapshot | null> {
    try {
      const now = this.now();
      if (!Number.isFinite(now)) throw new Error("owner_feed_clock_invalid");
      const fullRead = this.cursor === null || this.lastFullReadAt === null ||
        now < this.lastFullReadAt || now - this.lastFullReadAt >= FULL_REVALIDATION_MS;
      let cursor = fullRead ? null : this.cursor;
      const events = fullRead ? new Map<string, HelixEnvironmentMissionActivityProjection>() :
        new Map(this.events);
      for (let index = 0; index < MAX_PAGES_PER_REFRESH; index += 1) {
        const raw = await this.readPage(cursor);
        const parsed = helixOwnerMissionActivityPageSchema.safeParse(raw);
        if (!parsed.success) throw new Error("owner_page_invalid");
        const page = parsed.data;
        if (page.session_identity.scope.room_ref !== this.selection.roomId ||
            page.session_identity.mission_id !== this.selection.missionId ||
            page.session_identity.mission_revision !== this.selection.missionRevision ||
            page.session_identity.binding_epoch !== this.selection.bindingEpoch ||
            page.run_id !== this.selection.runId)
          throw new Error("owner_selection_changed");
        if (this.identity &&
            !isDeepStrictEqual(this.identity, page.session_identity))
          throw new Error("owner_session_changed");
        this.identity = page.session_identity;
        for (const item of page.projections)
          events.set(item.activity_event_id, item);
        if (!page.has_more) {
          this.cursor = page.poll_cursor;
          this.complete = true;
          if (fullRead) this.lastFullReadAt = now;
          const projections = [...events.values()]
            .sort((a, b) => a.projection_sequence - b.projection_sequence)
            .slice(-3);
          this.events = new Map(projections.map(item => [item.activity_event_id, item]));
          return { sessionIdentity: this.identity, projections };
        }
        cursor = page.next_cursor;
        this.complete = false;
      }
      // The owner route is bounded to 25 events per page. Carry an unfinished
      // scan across monitor polls, but never expose its partial projections.
      // The ordinary five-second full reread still restarts from recent state
      // if a busy stream never finishes within that freshness window.
      if (cursor === null) throw new Error("owner_pagination_invalid");
      this.cursor = cursor;
      this.events = new Map([...events.values()]
        .sort((a, b) => a.projection_sequence - b.projection_sequence)
        .slice(-3).map(item => [item.activity_event_id, item]));
      if (fullRead) this.lastFullReadAt = now;
      return null;
    } catch {
      this.clear();
      return null;
    }
  }

  currentIdentity(): SessionIdentity | null {
    return this.complete ? this.identity : null;
  }

  clear(): void {
    this.cursor = null;
    this.identity = null;
    this.events.clear();
    this.complete = false;
    this.lastFullReadAt = null;
  }
}

export function buildNativeMissionHudFrame(input: {
  snapshot: OwnerMissionHudSnapshot;
  player: CurrentMinecraftPlayerStatus;
  nowMs?: number;
}): HelixEnvironmentMissionNativeHudFrame | null {
  const nowMs = input.nowMs ?? Date.now();
  if (!Number.isFinite(nowMs)) return null;
  const candidate = {
    schema: HELIX_ENVIRONMENT_MISSION_NATIVE_HUD_FRAME_SCHEMA,
    ...input.snapshot.sessionIdentity,
    client_process_id: input.player.clientProcessId,
    observed_at: new Date(nowMs).toISOString(),
    projections: input.snapshot.projections.filter(item => {
      const age = nowMs - Date.parse(item.observed_at);
      return age >= -5_000 && age <= 60_000;
    }).slice(-3),
    content_role: "mission_activity_not_assistant_answer",
    private_reasoning_included: false, raw_content_included: false,
    action_authority_granted: false, answer_authority: false,
    assistant_answer: false, terminal_eligible: false,
  };
  return helixEnvironmentMissionNativeHudFrameSchema.safeParse(candidate).data ?? null;
}
