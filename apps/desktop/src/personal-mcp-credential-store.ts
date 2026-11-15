import { createPrivateKey, createPublicKey, timingSafeEqual, X509Certificate } from "node:crypto";
import { AsyncEntry } from "@napi-rs/keyring";
import { z } from "zod";
import {
  personalMcpTlsIdentityCoversGrant,
  type PersonalMcpTlsIdentity,
} from "../../../server/services/helix-account/personal-mcp-local-tls";

const serviceName = "CasimirBot.PersonalMcp.Transport.v2";
const slotPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu;
const fingerprintPattern = /^[a-f0-9]{64}$/u;
const recordSchema = z.object({
  schema: z.literal("casimirbot.personal_mcp_transport_identity/2"),
  slotId: z.string().regex(slotPattern),
  installationId: z.string().min(1).max(160),
  profileId: z.string().min(1).max(160),
  deviceId: z.string().min(1).max(160),
  grant: z.object({
    auth0Subject: z.string().min(1).max(256),
    grantId: z.string().min(1).max(160),
    revision: z.number().int().nonnegative().refine(Number.isSafeInteger),
    recoveryGeneration: z.number().int().nonnegative().refine(Number.isSafeInteger),
    expiresAt: z.string().min(1).max(64),
  }).strict(),
  client: z.object({
    certPem: z.string().min(1).max(2048),
    keyPem: z.string().min(1).max(2048),
    fingerprintSha256: z.string().regex(fingerprintPattern),
  }).strict(),
  serverFingerprintSha256: z.string().regex(fingerprintPattern),
}).strict();

export type PersonalMcpCredentialRecord = z.infer<typeof recordSchema>;
type CredentialEntry = Pick<AsyncEntry, "getSecret" | "setSecret" | "deletePassword">;
const maxRecordBytes = 2400;

export function matchesPersonalMcpCredentialBinding(
  expected: PersonalMcpCredentialRecord,
  current: PersonalMcpCredentialRecord,
): boolean {
  return current.slotId === expected.slotId &&
    current.installationId === expected.installationId &&
    current.profileId === expected.profileId &&
    current.deviceId === expected.deviceId &&
    current.client.fingerprintSha256 === expected.client.fingerprintSha256 &&
    current.serverFingerprintSha256 === expected.serverFingerprintSha256 &&
    current.grant.auth0Subject === expected.grant.auth0Subject &&
    current.grant.grantId === expected.grant.grantId &&
    current.grant.revision === expected.grant.revision &&
    current.grant.recoveryGeneration === expected.grant.recoveryGeneration &&
    current.grant.expiresAt === expected.grant.expiresAt;
}

function validateRecord(value: unknown, slotId: string): PersonalMcpCredentialRecord {
  const parsed = recordSchema.safeParse(value);
  if (!parsed.success || parsed.data.slotId !== slotId) {
    throw new Error("personal_mcp_credential_invalid");
  }
  const record = parsed.data;
  try {
    const certificate = new X509Certificate(record.client.certPem);
    const privateKey = createPrivateKey(record.client.keyPem);
    const publicFromPrivate = createPublicKey(privateKey).export({ type: "spki", format: "der" });
    const publicFromCertificate = certificate.publicKey.export({ type: "spki", format: "der" });
    const validFrom = Date.parse(certificate.validFrom);
    const validTo = Date.parse(certificate.validTo);
    const grantExpiresAt = Date.parse(record.grant.expiresAt);
    if (certificate.fingerprint256.replaceAll(":", "").toLowerCase() !==
        record.client.fingerprintSha256 ||
        !timingSafeEqual(publicFromPrivate, publicFromCertificate) ||
        !Number.isFinite(validFrom) || !Number.isFinite(validTo) ||
        validFrom > Date.now() || validTo <= Date.now() ||
        !Number.isFinite(grantExpiresAt) || grantExpiresAt <= Date.now() ||
        !personalMcpTlsIdentityCoversGrant(record.client, record.grant.expiresAt, "client") ||
        !certificate.keyUsage?.includes("1.3.6.1.5.5.7.3.2")) {
      throw new Error("invalid certificate");
    }
  } catch {
    throw new Error("personal_mcp_credential_invalid");
  }
  return record;
}

export class PersonalMcpCredentialStore {
  private readonly entry: CredentialEntry;

  constructor(readonly slotId: string, entry?: CredentialEntry) {
    if (!slotPattern.test(slotId)) throw new Error("personal_mcp_slot_invalid");
    this.entry = entry ?? new AsyncEntry(serviceName, slotId);
  }

  async read(expected: {
    installationId: string;
    profileId: string;
    deviceId: string;
  }): Promise<PersonalMcpCredentialRecord | null> {
    const raw = await this.entry.getSecret();
    if (raw === null) return null;
    if (raw.length > maxRecordBytes) throw new Error("personal_mcp_credential_invalid");
    let decoded: unknown;
    try {
      decoded = JSON.parse(Buffer.from(raw).toString("utf8")) as unknown;
    } catch {
      throw new Error("personal_mcp_credential_invalid");
    }
    const record = validateRecord(decoded, this.slotId);
    if (record.installationId !== expected.installationId ||
        record.profileId !== expected.profileId ||
        record.deviceId !== expected.deviceId) {
      throw new Error("personal_mcp_credential_context_mismatch");
    }
    return record;
  }

  async write(input: {
    installationId: string;
    profileId: string;
    deviceId: string;
    grant: PersonalMcpCredentialRecord["grant"];
    client: PersonalMcpTlsIdentity;
    serverFingerprintSha256: string;
  }): Promise<void> {
    const record = validateRecord({
      schema: "casimirbot.personal_mcp_transport_identity/2",
      slotId: this.slotId,
      ...input,
    }, this.slotId);
    const serialized = Buffer.from(JSON.stringify(record), "utf8");
    if (serialized.length > maxRecordBytes) throw new Error("personal_mcp_credential_invalid");
    await this.entry.setSecret(serialized);
  }

  async clear(): Promise<boolean> {
    return this.entry.deletePassword();
  }
}
