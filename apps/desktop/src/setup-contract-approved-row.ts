import { z } from "zod";

const hash = z.string().regex(/^[a-f0-9]{64}$/u);
const rowSchema = z.object({
  request_id: z.string().uuid(), profile_ref: z.string().min(1),
  connection_kind: z.enum(["developer_tunnel", "personal_stdio"])
    .default("developer_tunnel"),
  installation_ref: z.string().min(1), executable_sha256: hash,
  package_sha256: hash, review_revision: hash,
  verified_update_continuation: z.boolean().optional().default(false),
  signed_update_continuation: z.boolean().optional().default(false),
  status: z.literal("approved"),
  approval: z.object({ reviewedRevision: hash,
    expiresAtMs: z.number().int().positive(),
    autoResumeSelectedScopes: z.literal(true).optional() }).passthrough(),
  scopes: z.array(z.object({ branch: z.string() }).passthrough()).min(1).max(8),
}).passthrough();
const listSchema = z.object({ ok: z.literal(true),
  requests: z.array(z.unknown()),
  selected_scope_continuation: z.unknown().nullable().optional(),
  signed_scope_continuations: z.array(z.unknown()).optional(),
}).passthrough();

/** Parses a fresh owner-authenticated service read. A prior package is usable
 * only when the owner explicitly reviewed selected-scope continuation and the
 * native private update channel verifies the currently running build. */
export function approvedSetupContractRow(input: Readonly<{
  body: unknown; requestId: string; profileRef: string; deviceRef: string;
  executableSha256: string; packageSha256: string; nowMs: number;
  verifiedPrivateUpdate: boolean;
  verifiedSignedUpdate?: boolean;
  expectedConnectionKind?: "developer_tunnel" | "personal_stdio";
}>): z.infer<typeof rowSchema> | null {
  const parsed = listSchema.safeParse(input.body);
  if (!parsed.success || !Number.isSafeInteger(input.nowMs)) return null;
  const exact = parsed.data.requests.filter(candidate =>
    candidate && typeof candidate === "object" &&
    (candidate as Record<string, unknown>).request_id === input.requestId);
  if (exact.length > 1) return null;
  const continued = exact.length === 0 && input.verifiedPrivateUpdate
    ? parsed.data.selected_scope_continuation : null;
  const signedRows = exact.length === 0 && input.verifiedSignedUpdate === true &&
    input.expectedConnectionKind === "personal_stdio"
    ? (parsed.data.signed_scope_continuations ?? []).filter(candidate =>
      candidate && typeof candidate === "object" &&
      (candidate as Record<string, unknown>).request_id === input.requestId)
    : [];
  if (signedRows.length > 1 || (continued && signedRows.length)) return null;
  const record = rowSchema.safeParse(exact[0] ?? continued ?? signedRows[0]);
  if (!record.success) return null;
  const value = record.data;
  if (value.request_id !== input.requestId ||
      value.connection_kind !== (input.expectedConnectionKind ?? "developer_tunnel") ||
      value.profile_ref !== input.profileRef ||
      value.installation_ref !== input.deviceRef ||
      value.approval.reviewedRevision !== value.review_revision ||
      value.approval.expiresAtMs <= input.nowMs) return null;
  const samePackage = value.executable_sha256 === input.executableSha256 &&
    value.package_sha256 === input.packageSha256;
  if (exact.length === 1) return samePackage ? value : null;
  if (signedRows.length === 1)
    return !samePackage && value.signed_update_continuation &&
      value.approval.autoResumeSelectedScopes === true ? value : null;
  return !samePackage && value.verified_update_continuation &&
    value.approval.autoResumeSelectedScopes === true ? value : null;
}
