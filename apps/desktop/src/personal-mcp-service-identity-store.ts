import { createPrivateKey, createPublicKey, timingSafeEqual, X509Certificate } from "node:crypto";
import { AsyncEntry } from "@napi-rs/keyring";
import { z } from "zod";
import {
  personalMcpTlsIdentityCoversGrant,
  type PersonalMcpTlsIdentity,
} from "../../../server/services/helix-account/personal-mcp-local-tls";

const serviceName = "CasimirBot.PersonalMcp.ServiceIdentity.v1";
const slotPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu;
const fingerprintPattern = /^[a-f0-9]{64}$/u;
const bindingSchema = z.object({
  profileId: z.string().min(1).max(160),
  auth0Subject: z.string().min(1).max(256),
  installationId: z.string().min(1).max(160),
  slotId: z.string().regex(slotPattern),
  deviceId: z.string().min(1).max(160),
  recoveryGeneration: z.number().int().nonnegative().refine(Number.isSafeInteger),
  grantId: z.string().min(1).max(160),
  grantRevision: z.number().int().nonnegative().refine(Number.isSafeInteger),
  clientFingerprintSha256: z.string().regex(fingerprintPattern),
  scopes: z.array(z.string().min(1).max(160)).min(1).max(128),
}).strict();
const recordSchema = z.object({
  schema: z.literal("casimirbot.personal_mcp_service_identity/1"),
  binding: bindingSchema,
  grantExpiresAt: z.string().min(1).max(64),
  server: z.object({
    certPem: z.string().min(1).max(2048),
    keyPem: z.string().min(1).max(2048),
    fingerprintSha256: z.string().regex(fingerprintPattern),
  }).strict(),
}).strict();

type CredentialEntry = Pick<AsyncEntry, "getSecret" | "setSecret" | "deletePassword">;
const maxRecordBytes = 32_768;

type ServiceIdentityBinding = Readonly<{
  profileId: string;
  auth0Subject: string;
  installationId: string;
  slotId: string;
  deviceId: string;
  recoveryGeneration: number;
  grantId: string;
  grantRevision: number;
  clientFingerprintSha256: string;
  scopes: readonly string[];
}>;

function validateRecord(value: unknown, slotId: string): z.infer<typeof recordSchema> {
  const parsed = recordSchema.safeParse(value);
  if (!parsed.success || parsed.data.binding.slotId !== slotId) {
    throw new Error("personal_mcp_service_identity_invalid");
  }
  const record = parsed.data;
  try {
    const certificate = new X509Certificate(record.server.certPem);
    const publicFromPrivate = createPublicKey(createPrivateKey(record.server.keyPem))
      .export({ type: "spki", format: "der" });
    const publicFromCertificate = certificate.publicKey.export({ type: "spki", format: "der" });
    if (!timingSafeEqual(publicFromPrivate, publicFromCertificate) ||
        !personalMcpTlsIdentityCoversGrant(record.server, record.grantExpiresAt, "server")) {
      throw new Error("invalid server certificate");
    }
  } catch {
    throw new Error("personal_mcp_service_identity_invalid");
  }
  return record;
}

function matchesBinding(
  saved: z.infer<typeof bindingSchema>,
  expected: ServiceIdentityBinding,
): boolean {
  return saved.profileId === expected.profileId &&
    saved.auth0Subject === expected.auth0Subject &&
    saved.installationId === expected.installationId &&
    saved.slotId === expected.slotId &&
    saved.deviceId === expected.deviceId &&
    saved.recoveryGeneration === expected.recoveryGeneration &&
    saved.grantId === expected.grantId &&
    saved.grantRevision === expected.grantRevision &&
    saved.clientFingerprintSha256 === expected.clientFingerprintSha256 &&
    saved.scopes.length === expected.scopes.length &&
    saved.scopes.every((scope, index) => scope === expected.scopes[index]);
}

export class PersonalMcpServiceIdentityStore {
  private readonly entry: CredentialEntry;

  constructor(readonly slotId: string, entry?: CredentialEntry) {
    if (!slotPattern.test(slotId)) throw new Error("personal_mcp_slot_invalid");
    this.entry = entry ?? new AsyncEntry(serviceName, slotId);
  }

  async read(expected: {
    binding: ServiceIdentityBinding;
    grantExpiresAt: string;
  }): Promise<PersonalMcpTlsIdentity | null> {
    const raw = await this.entry.getSecret();
    if (raw === null) return null;
    if (raw.length > maxRecordBytes) throw new Error("personal_mcp_service_identity_invalid");
    let decoded: unknown;
    try {
      decoded = JSON.parse(Buffer.from(raw).toString("utf8")) as unknown;
    } catch {
      throw new Error("personal_mcp_service_identity_invalid");
    }
    const record = validateRecord(decoded, this.slotId);
    if (record.grantExpiresAt !== expected.grantExpiresAt ||
        !matchesBinding(record.binding, expected.binding)) {
      throw new Error("personal_mcp_service_identity_context_mismatch");
    }
    return record.server;
  }

  async write(input: {
    binding: ServiceIdentityBinding;
    grantExpiresAt: string;
    server: PersonalMcpTlsIdentity;
  }): Promise<void> {
    const record = validateRecord({
      schema: "casimirbot.personal_mcp_service_identity/1",
      ...input,
    }, this.slotId);
    const serialized = Buffer.from(JSON.stringify(record), "utf8");
    if (serialized.length > maxRecordBytes) throw new Error("personal_mcp_service_identity_invalid");
    await this.entry.setSecret(serialized);
  }

  async clear(): Promise<boolean> {
    return this.entry.deletePassword();
  }
}
