import crypto, { type JsonWebKey, type KeyObject } from "node:crypto";
import { AsyncEntry } from "@napi-rs/keyring";
import { z } from "zod";

const serviceName = "CasimirBot.PersonalMcp.InstallationKey.v1";
const id = z.string().min(1).max(256).refine(value =>
  !/[\x00-\x1f\x7f]/u.test(value));
const recordSchema = z.object({
  schema: z.literal("casimirbot.personal_mcp_installation_key/1"),
  profileId: id,
  auth0Subject: id,
  installationId: id,
  deviceId: id,
  privateKeyPkcs8B64: z.string().min(1).max(512),
  publicJwk: z.object({
    crv: z.literal("Ed25519"), kty: z.literal("OKP"),
    x: z.string().regex(/^[A-Za-z0-9_-]{43}$/u),
  }).strict(),
}).strict();

export type PersonalMcpInstallationKeyContext = Readonly<{
  profileId: string;
  auth0Subject: string;
  installationId: string;
  deviceId: string;
}>;
export type PersonalMcpInstallationKey = Readonly<{
  privateKey: KeyObject;
  publicJwk: JsonWebKey;
  keyThumbprint: string;
}>;
type CredentialEntry = Pick<AsyncEntry, "getSecret" | "setSecret">;
const deny = (): never => { throw new Error("personal_mcp_installation_key_invalid"); };

function checkedContext(context: PersonalMcpInstallationKeyContext): void {
  if (!context || ![context.profileId, context.auth0Subject,
    context.installationId, context.deviceId].every(value => id.safeParse(value).success)) deny();
}

function decode(value: unknown, expected: PersonalMcpInstallationKeyContext):
  PersonalMcpInstallationKey {
  const parsed = recordSchema.safeParse(value);
  if (!parsed.success) return deny();
  const record = parsed.data;
  if (record.profileId !== expected.profileId ||
      record.auth0Subject !== expected.auth0Subject ||
      record.installationId !== expected.installationId ||
      record.deviceId !== expected.deviceId) deny();
  try {
    const encoded = record.privateKeyPkcs8B64;
    const bytes = Buffer.from(encoded, "base64");
    if (bytes.toString("base64") !== encoded) deny();
    const privateKey = crypto.createPrivateKey({ key: bytes,
      format: "der", type: "pkcs8" });
    if (privateKey.asymmetricKeyType !== "ed25519") deny();
    const publicJwk = crypto.createPublicKey(privateKey)
      .export({ format: "jwk" });
    if (publicJwk.crv !== record.publicJwk.crv ||
        publicJwk.kty !== record.publicJwk.kty ||
        publicJwk.x !== record.publicJwk.x) deny();
    return Object.freeze({ privateKey,
      publicJwk: record.publicJwk as JsonWebKey,
      keyThumbprint: crypto.createHash("sha256").update(JSON.stringify({
        crv: record.publicJwk.crv, kty: record.publicJwk.kty,
        x: record.publicJwk.x,
      })).digest("hex") });
  } catch { return deny(); }
}

export class PersonalMcpInstallationKeyStore {
  private readonly entry: CredentialEntry;

  constructor(readonly context: PersonalMcpInstallationKeyContext,
    entry?: CredentialEntry) {
    checkedContext(context);
    const account = crypto.createHash("sha256").update(JSON.stringify([
      context.profileId, context.auth0Subject, context.installationId,
      context.deviceId,
    ])).digest("hex");
    this.entry = entry ?? new AsyncEntry(serviceName, account);
  }

  async read(): Promise<PersonalMcpInstallationKey | null> {
    const raw = await this.entry.getSecret();
    if (raw === null) return null;
    if (raw.length > 2_048) deny();
    try { return decode(JSON.parse(Buffer.from(raw).toString("utf8")) as unknown,
      this.context); }
    catch { return deny(); }
  }

  async createForRegistration(): Promise<PersonalMcpInstallationKey> {
    const existing = await this.read();
    if (existing) return existing;
    const pair = crypto.generateKeyPairSync("ed25519");
    const record = {
      schema: "casimirbot.personal_mcp_installation_key/1",
      ...this.context,
      privateKeyPkcs8B64: pair.privateKey.export({ format: "der",
        type: "pkcs8" }).toString("base64"),
      publicJwk: pair.publicKey.export({ format: "jwk" }),
    };
    decode(record, this.context);
    await this.entry.setSecret(Buffer.from(JSON.stringify(record), "utf8"));
    return (await this.read()) ?? deny();
  }
}
