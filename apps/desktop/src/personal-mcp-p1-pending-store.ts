import { createHash } from "node:crypto";
import { AsyncEntry } from "@napi-rs/keyring";
import { z } from "zod";
import { personalMcpInitialApprovalTargetRef,
  type PersonalMcpApprovalTarget } from
  "../../../server/services/helix-account/personal-mcp-target-ref";

const serviceName = "CasimirBot.PersonalMcp.PendingEnrollment.v1";
const contextSchema = z.object({
  profileId: z.string().min(1).max(160),
  auth0Subject: z.string().min(1).max(256),
  installationId: z.string().regex(/^desktop_install_[a-f0-9]{32}$/u),
  deviceId: z.string().regex(/^desktop_device_[A-Za-z0-9_-]{22}$/u),
}).strict();
const targetSchema = z.object({
  installationId: contextSchema.shape.installationId,
  slotId: z.string().uuid(),
  deviceId: contextSchema.shape.deviceId,
  clientFingerprintSha256: z.string().regex(/^[a-f0-9]{64}$/u),
  scopes: z.array(z.string().regex(/^[a-z][a-z0-9_.:-]{1,159}$/u))
    .min(1).max(128).refine(scopes => new Set(scopes).size === scopes.length),
}).strict();
const recordSchema = z.object({
  schema: z.literal("casimirbot.personal_mcp_pending_enrollment/1"),
  context: contextSchema,
  target: targetSchema,
}).strict();
type Context = z.infer<typeof contextSchema>;
type Entry = Pick<AsyncEntry, "getSecret" | "setSecret" | "deletePassword">;
const deny = (): never => { throw new Error("personal_mcp_p1_pending_invalid"); };
const sameTarget = (a: PersonalMcpApprovalTarget,
  b: PersonalMcpApprovalTarget): boolean =>
  personalMcpInitialApprovalTargetRef(a) === personalMcpInitialApprovalTargetRef(b);

export class PersonalMcpP1PendingStore {
  private readonly entry: Entry;
  readonly context: Context;

  constructor(context: Context, entry?: Entry) {
    const parsed = contextSchema.safeParse(context);
    if (!parsed.success || !parsed.data)
      throw new Error("personal_mcp_p1_pending_invalid");
    this.context = parsed.data;
    const accountKey = createHash("sha256").update(JSON.stringify(this.context))
      .digest("hex");
    this.entry = entry ?? new AsyncEntry(serviceName, accountKey);
  }

  async read(): Promise<PersonalMcpApprovalTarget | null> {
    const raw = await this.entry.getSecret();
    if (raw === null) return null;
    if (raw.length > 2_048) return deny();
    let decoded: unknown;
    try { decoded = JSON.parse(Buffer.from(raw).toString("utf8")); }
    catch { return deny(); }
    const parsed = recordSchema.safeParse(decoded);
    if (!parsed.success ||
        parsed.data.context.profileId !== this.context.profileId ||
        parsed.data.context.auth0Subject !== this.context.auth0Subject ||
        parsed.data.context.installationId !== this.context.installationId ||
        parsed.data.context.deviceId !== this.context.deviceId ||
        parsed.data.target.installationId !== this.context.installationId ||
        parsed.data.target.deviceId !== this.context.deviceId) return deny();
    try { personalMcpInitialApprovalTargetRef(parsed.data.target); }
    catch { return deny(); }
    return parsed.data.target;
  }

  async write(target: PersonalMcpApprovalTarget): Promise<void> {
    const parsed = targetSchema.safeParse(target);
    if (!parsed.success ||
        parsed.data.installationId !== this.context.installationId ||
        parsed.data.deviceId !== this.context.deviceId) return deny();
    try { personalMcpInitialApprovalTargetRef(parsed.data); }
    catch { return deny(); }
    const existing = await this.read();
    if (existing && !sameTarget(existing, parsed.data))
      return deny();
    await this.entry.setSecret(Buffer.from(JSON.stringify({
      schema: "casimirbot.personal_mcp_pending_enrollment/1",
      context: this.context, target: parsed.data,
    }), "utf8"));
  }

  async clear(target: PersonalMcpApprovalTarget): Promise<void> {
    const parsed = targetSchema.safeParse(target);
    if (!parsed.success) return deny();
    const existing = await this.read();
    if (!existing) return;
    if (!sameTarget(existing, parsed.data)) return deny();
    await this.entry.deletePassword();
  }
}
