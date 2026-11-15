import { z } from "zod";
import { discordStreamSourceRefSchema } from
  "../../../shared/discord-stream-selection";
import { approvedSetupContractRow } from "./setup-contract-approved-row";

const scope = z.object({
  branch: z.literal("discord_stream"),
  destination_ref: z.string().min(1),
  source_refs: z.array(discordStreamSourceRefSchema).min(1).max(32),
  selection_mode: z.enum(["selected", "all_approved"]),
  duration_hours: z.union([z.literal(1), z.literal(8), z.literal(24)]),
}).strict();
/** Recheck a current owner-approved exact source against the native package. */
export function approvedContractDiscordSource(input: Readonly<{
  body: unknown; requestId: string; sourceRef: string; profileRef: string;
  deviceRef: string; executableSha256: string; packageSha256: string;
  nowMs: number; verifiedPrivateUpdate?: boolean;
  verifiedSignedUpdate?: boolean;
  expectedConnectionKind?: "developer_tunnel" | "personal_stdio";
}>): Readonly<{ requestId: string; sourceRef: string;
  expiresAtMs: number }> | null {
  if (!discordStreamSourceRefSchema.safeParse(input.sourceRef).success) return null;
  const value = approvedSetupContractRow({ ...input,
    verifiedPrivateUpdate: input.verifiedPrivateUpdate === true,
    verifiedSignedUpdate: input.verifiedSignedUpdate === true });
  if (!value) return null;
  const candidates = value.scopes.filter(candidate => candidate.branch === "discord_stream");
  if (candidates.length !== 1) return null;
  const selected = scope.safeParse(candidates[0]);
  if (!selected.success ||
      new Set(selected.data.source_refs).size !== selected.data.source_refs.length ||
      !selected.data.source_refs.includes(input.sourceRef)) return null;
  return { requestId: value.request_id, sourceRef: input.sourceRef,
    expiresAtMs: value.approval.expiresAtMs };
}

export function filterCurrentContractDiscordGrants<T extends Readonly<{
  sourceRef: string; contractRequestId?: string; expiresAt?: string;
}>>(grants: readonly T[], input: Readonly<{
  body: unknown; profileRef: string; deviceRef: string;
  executableSha256: string; packageSha256: string;
  nowMs: number; nativeReady: boolean; verifiedPrivateUpdate?: boolean;
  verifiedSignedUpdate?: boolean;
  expectedConnectionKind?: "developer_tunnel" | "personal_stdio";
}>): T[] {
  return grants.filter(grant => {
    if (!grant.contractRequestId) return true;
    if (!input.nativeReady || !grant.expiresAt ||
        !Number.isFinite(Date.parse(grant.expiresAt))) return false;
    const approved = approvedContractDiscordSource({ ...input,
      requestId: grant.contractRequestId, sourceRef: grant.sourceRef });
    return Boolean(approved && approved.expiresAtMs >=
      Date.parse(grant.expiresAt));
  });
}
