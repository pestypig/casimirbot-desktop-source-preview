import { createHash, createPrivateKey, createPublicKey, generateKeyPairSync, randomUUID, sign, verify } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import {
  LOCAL_DEVELOPER_MAX_LIFETIME_MS, localDeveloperBundleSchema,
  localDeveloperRequestSchema, type LocalDeveloperBundle, type LocalDeveloperGrant,
  type LocalDeveloperRequest,
} from "../../../shared/local-developer-grant";
import type { ProviderCredentialKeyStoragePort } from "./provider-credential-key";

export const developerFingerprint = (publicKey: string): string =>
  createHash("sha256").update(Buffer.from(publicKey, "base64url")).digest("hex");
export const developerKeyPair = () => {
  const pair = generateKeyPairSync("ed25519");
  return {
    publicKey: pair.publicKey.export({ format: "der", type: "spki" }).toString("base64url"),
    privateKey: pair.privateKey.export({ format: "der", type: "pkcs8" }).toString("base64url"),
  };
};
export const signDeveloperPayload = (payload: object, privateKey: string): string =>
  sign(null, Buffer.from(JSON.stringify(payload)), createPrivateKey({
    key: Buffer.from(privateKey, "base64url"), format: "der", type: "pkcs8",
  })).toString("base64url");
export const verifyDeveloperPayload = (payload: object, signature: string, publicKey: string): boolean => {
  try {
    const parsed = createPublicKey({ key: Buffer.from(publicKey, "base64url"), format: "der", type: "spki" });
    return parsed.asymmetricKeyType === "ed25519" &&
      verify(null, Buffer.from(JSON.stringify(payload)), parsed, Buffer.from(signature, "base64url"));
  } catch { return false; }
};
const pairSchema = z.object({ publicKey: z.string(), privateKey: z.string() }).strict();
const stateSchema = z.object({
  schema: z.literal("casimir.local_developer_vault.v1"),
  device: pairSchema,
  issuer: pairSchema.nullable(), issuerProfileId: z.string().nullable(),
  trustedIssuers: z.record(z.string()),
  epochs: z.record(z.number().int().nonnegative()),
  revoked: z.array(z.string().uuid()).max(500),
  issued: z.array(z.object({ payload: localDeveloperBundleSchema.shape.grants.element.shape.payload,
    signature: z.string() }).strict()).max(100),
  imported: localDeveloperBundleSchema.nullable(),
  disabledProfiles: z.array(z.string()).max(100),
  lastSeenAt: z.number().int().nonnegative(),
  receipts: z.array(z.object({ action: z.string(), profileId: z.string(), grantId: z.string().nullable(), at: z.number() }).strict()).max(100).default([]),
}).strict();
type State = z.infer<typeof stateSchema>;

/** Native-only vault. No private material is exposed by status or portable files. */
export class LocalDeveloperAccess {
  private state: State | null = null;
  private readonly vaultPath: string;
  constructor(private readonly options: {
    userDataPath: string; deviceId: string; storage: ProviderCredentialKeyStoragePort;
    now?: () => number;
  }) { this.vaultPath = path.join(options.userDataPath, "security", "local-developer.dpapi"); }
  private now() { return (this.options.now ?? Date.now)(); }
  private decode(bytes: Buffer): State {
    let plaintext: string;
    try { plaintext = this.options.storage.decryptString(bytes); }
    catch { throw Error("developer_vault_unreadable"); }
    let parsed: State;
    try { parsed = stateSchema.parse(JSON.parse(plaintext)); }
    catch { throw Error("developer_vault_schema_invalid"); }
    try {
      const probe = { schema: "key_check" };
      for (const pair of [parsed.device, parsed.issuer].filter(Boolean))
        if (!verifyDeveloperPayload(probe, signDeveloperPayload(probe, pair!.privateKey), pair!.publicKey))
          throw Error("invalid_key");
    } catch { throw Error("developer_vault_key_invalid"); }
    return parsed;
  }
  private load(): State {
    if (!this.options.storage.isEncryptionAvailable()) throw Error("developer_vault_unavailable");
    if (this.state) return this.state;
    if (existsSync(this.vaultPath)) {
      let bytes: Buffer;
      try { bytes = readFileSync(this.vaultPath); }
      catch { throw Error("developer_vault_unreadable"); }
      this.state = this.decode(bytes);
      return this.state;
    }
    this.state = { schema: "casimir.local_developer_vault.v1", device: developerKeyPair(),
      issuer: null, issuerProfileId: null, trustedIssuers: {}, epochs: {}, revoked: [], issued: [],
      imported: null, disabledProfiles: [], lastSeenAt: this.now(), receipts: [] };
    this.save(); return this.state;
  }
  private save() {
    const state = this.state!;
    const bytes = this.options.storage.encryptString(JSON.stringify(state));
    mkdirSync(path.dirname(this.vaultPath), { recursive: true });
    const temp = `${this.vaultPath}.${randomUUID()}.tmp`;
    const previous = `${this.vaultPath}.previous`;
    const previousTemp = `${previous}.${randomUUID()}.tmp`;
    try {
      // Reject a failed encryption before it can replace the only usable vault.
      this.decode(bytes);
      if (existsSync(this.vaultPath)) {
        const oldBytes = readFileSync(this.vaultPath);
        // A cached in-memory state must not overwrite a vault damaged externally
        // or by an interrupted previous write. Preserve it for diagnosis.
        this.decode(oldBytes);
        writeFileSync(previousTemp, oldBytes, { flag: "wx", mode: 0o600, flush: true });
        renameSync(previousTemp, previous);
      }
      // Flush file data before the atomic rename. The encrypted previous copy is
      // retained for owner-reviewed recovery, never loaded automatically: doing
      // so could roll back a revocation or disabled grant.
      writeFileSync(temp, bytes, { flag: "wx", mode: 0o600, flush: true });
      renameSync(temp, this.vaultPath);
    } finally {
      rmSync(temp, { force: true });
      rmSync(previousTemp, { force: true });
    }
  }
  private checkClock() {
    const state = this.load();
    if (this.now() + 5000 < state.lastSeenAt) throw Error("developer_clock_rollback");
    state.lastSeenAt = Math.max(state.lastSeenAt, this.now());
  }
  private record(action: string, profileId: string, grantId: string | null = null) {
    const state = this.load();
    state.receipts = [...state.receipts, { action, profileId, grantId, at: this.now() }].slice(-100);
  }
  initializeIssuer(profileId: string) {
    const state = this.load();
    if (state.issuer) throw Error("developer_issuer_already_initialized");
    state.issuer = developerKeyPair(); state.issuerProfileId = profileId;
    state.trustedIssuers[developerFingerprint(state.issuer.publicKey)] = state.issuer.publicKey;
    this.record("issuer_initialized", profileId);
    this.save();
  }
  request(profileId: string): LocalDeveloperRequest {
    this.checkClock(); const state = this.load();
    const payload = { schema: "casimir.local_developer_request.v1" as const, profileId,
      deviceId: this.options.deviceId, publicKey: state.device.publicKey,
      requestId: randomUUID(), issuedAt: this.now() };
    this.save(); return localDeveloperRequestSchema.parse({ payload, signature: signDeveloperPayload(payload, state.device.privateKey) });
  }
  inspectRequest(value: unknown): LocalDeveloperRequest {
    const request = localDeveloperRequestSchema.parse(value);
    if (!verifyDeveloperPayload(request.payload, request.signature, request.payload.publicKey) ||
        request.payload.issuedAt > this.now() + 5000 || this.now() - request.payload.issuedAt > LOCAL_DEVELOPER_MAX_LIFETIME_MS)
      throw Error("developer_request_invalid");
    return request;
  }
  issue(value: unknown, issuerProfileId: string): LocalDeveloperBundle {
    this.checkClock(); const state = this.load();
    if (!state.issuer || state.issuerProfileId !== issuerProfileId) throw Error("developer_issuer_owner_required");
    if (state.issued.length >= 100) throw Error("developer_grant_capacity");
    const request = this.inspectRequest(value);
    const payload: LocalDeveloperGrant["payload"] = {
      schema: "casimir.local_developer_grant.v1", audience: "casimir.installed_local_developer", scope: "local_developer",
      grantId: randomUUID(), issuerId: developerFingerprint(state.issuer.publicKey),
      profileId: request.payload.profileId, deviceId: request.payload.deviceId, publicKey: request.payload.publicKey,
      issuedAt: this.now(), expiresAt: this.now() + LOCAL_DEVELOPER_MAX_LIFETIME_MS,
    };
    const grant = { payload, signature: signDeveloperPayload(payload, state.issuer.privateKey) };
    state.issued.push(grant);
    this.record("grant_issued", request.payload.profileId, payload.grantId);
    this.save(); return { ...this.bundle(issuerProfileId), grants: [grant] };
  }
  bundle(issuerProfileId: string): LocalDeveloperBundle {
    this.checkClock(); const state = this.load();
    if (!state.issuer || state.issuerProfileId !== issuerProfileId || !state.issued.length)
      throw Error("developer_issuer_owner_required");
    const issuerId = developerFingerprint(state.issuer.publicKey);
    const payload = { schema: "casimir.local_developer_revocations.v1" as const,
      issuerId, epoch: state.epochs[issuerId] ?? 0, issuedAt: this.now(),
      expiresAt: this.now() + LOCAL_DEVELOPER_MAX_LIFETIME_MS, revoked: [...state.revoked].sort() };
    return localDeveloperBundleSchema.parse({ schema: "casimir.local_developer_usb.v1",
      issuerPublicKey: state.issuer.publicKey, grants: state.issued,
      revocations: { payload, signature: signDeveloperPayload(payload, state.issuer.privateKey) } });
  }
  preview(value: unknown, profileId: string) {
    const bundle = localDeveloperBundleSchema.parse(value);
    this.validateBundle(bundle);
    const issuerId = developerFingerprint(bundle.issuerPublicKey);
    const grant = [...bundle.grants].reverse().filter(g => g.payload.profileId === profileId &&
      g.payload.deviceId === this.options.deviceId && g.payload.publicKey === this.load().device.publicKey)
      .sort((a, b) => b.payload.issuedAt - a.payload.issuedAt)[0];
    if (!grant) throw Error("developer_grant_device_or_profile_mismatch");
    this.validateGrant(grant, bundle);
    return { issuerId, grantId: grant.payload.grantId, expiresAt: grant.payload.expiresAt,
      trusted: this.load().trustedIssuers[issuerId] === bundle.issuerPublicKey };
  }
  import(value: unknown, profileId: string, approvedIssuerId: string) {
    this.checkClock(); const bundle = localDeveloperBundleSchema.parse(value);
    const preview = this.preview(bundle, profileId);
    if (preview.issuerId !== approvedIssuerId) throw Error("developer_issuer_not_approved");
    const state = this.load();
    state.trustedIssuers[preview.issuerId] = bundle.issuerPublicKey;
    state.epochs[preview.issuerId] = bundle.revocations.payload.epoch;
    state.revoked = [...new Set([...state.revoked, ...bundle.revocations.payload.revoked])];
    if (state.revoked.length > 500) throw Error("developer_revocation_capacity");
    state.imported = bundle;
    state.disabledProfiles = state.disabledProfiles.filter(p => p !== profileId);
    this.record("grant_imported", profileId, preview.grantId);
    this.save();
  }
  importRenewalFromTrustedIssuer(value: unknown, profileId: string): boolean {
    const state = this.load();
    if (state.disabledProfiles.includes(profileId) || !state.imported) return false;
    const currentIssuer = developerFingerprint(state.imported.issuerPublicKey);
    if (state.trustedIssuers[currentIssuer] !== state.imported.issuerPublicKey) return false;
    const preview = this.preview(value, profileId);
    if (!preview.trusted || preview.issuerId !== currentIssuer) return false;
    const currentIssuedAt = state.imported.grants
      .filter(grant => grant.payload.profileId === profileId &&
        grant.payload.deviceId === this.options.deviceId &&
        grant.payload.publicKey === state.device.publicKey)
      .reduce((latest, grant) => Math.max(latest, grant.payload.issuedAt), 0);
    if (currentIssuedAt === 0) return false;
    const nextIssuedAt = localDeveloperBundleSchema.parse(value).grants
      .find(grant => grant.payload.grantId === preview.grantId)?.payload.issuedAt ?? 0;
    if (nextIssuedAt <= currentIssuedAt) return false;
    this.import(value, profileId, currentIssuer);
    return true;
  }
  importRevocations(value: unknown) {
    this.checkClock(); const bundle = localDeveloperBundleSchema.parse(value);
    this.validateBundle(bundle);
    const state = this.load(); const issuerId = developerFingerprint(bundle.issuerPublicKey);
    if (state.trustedIssuers[issuerId] !== bundle.issuerPublicKey) throw Error("developer_issuer_not_trusted");
    const revoked = [...new Set([...state.revoked, ...bundle.revocations.payload.revoked])];
    if (revoked.length > 500) throw Error("developer_revocation_capacity");
    state.revoked = revoked; state.epochs[issuerId] = bundle.revocations.payload.epoch;
    if (state.imported?.issuerPublicKey === bundle.issuerPublicKey)
      state.imported = { ...state.imported, revocations: bundle.revocations };
    this.record("revocations_imported", state.issuerProfileId ?? "recipient");
    this.save();
  }
  private validateBundle(bundle: LocalDeveloperBundle) {
    const issuerId = developerFingerprint(bundle.issuerPublicKey);
    const rev = bundle.revocations;
    if (rev.payload.issuerId !== issuerId ||
        !verifyDeveloperPayload(rev.payload, rev.signature, bundle.issuerPublicKey)) throw Error("developer_signature_invalid");
    this.validateTime(rev.payload);
    if (rev.payload.epoch < (this.load().epochs[issuerId] ?? 0)) throw Error("developer_revocation_rollback");
  }
  private validateTime(value: { issuedAt: number; expiresAt: number }) {
    if (value.issuedAt > this.now() + 5000 || value.expiresAt <= this.now() ||
        value.expiresAt <= value.issuedAt || value.expiresAt - value.issuedAt > LOCAL_DEVELOPER_MAX_LIFETIME_MS)
      throw Error("developer_grant_expired_or_invalid_time");
  }
  private validateGrant(grant: LocalDeveloperGrant, bundle: LocalDeveloperBundle) {
    if (grant.payload.issuerId !== developerFingerprint(bundle.issuerPublicKey) ||
        !verifyDeveloperPayload(grant.payload, grant.signature, bundle.issuerPublicKey)) throw Error("developer_signature_invalid");
    this.validateTime(grant.payload);
    if (this.load().revoked.includes(grant.payload.grantId) || bundle.revocations.payload.revoked.includes(grant.payload.grantId))
      throw Error("developer_grant_revoked");
  }
  active(profileId: string): LocalDeveloperGrant | null {
    this.checkClock(); const state = this.load();
    if (state.disabledProfiles.includes(profileId) || !state.imported) return null;
    const preview = this.preview(state.imported, profileId);
    if (!preview.trusted) throw Error("developer_issuer_not_trusted");
    this.save(); return state.imported.grants.find(g => g.payload.grantId === preview.grantId)!;
  }
  disable(profileId: string) {
    const state = this.load();
    if (!state.disabledProfiles.includes(profileId)) state.disabledProfiles.push(profileId);
    this.record("grant_disabled", profileId);
    this.save();
  }
  revoke(grantId: string, issuerProfileId: string) {
    const state = this.load();
    if (!state.issuer || state.issuerProfileId !== issuerProfileId || !state.issued.some(g => g.payload.grantId === grantId))
      throw Error("developer_issuer_owner_required");
    if (!state.revoked.includes(grantId)) {
      if (state.revoked.length >= 500) throw Error("developer_revocation_capacity");
      state.revoked.push(grantId);
      const issuerId = developerFingerprint(state.issuer.publicKey);
      state.epochs[issuerId] = (state.epochs[issuerId] ?? 0) + 1;
      this.record("grant_revoked", issuerProfileId, grantId);
      this.save();
    }
  }
  status(profileId: string) {
    const state = this.load(); let grant: LocalDeveloperGrant | null = null;
    try { grant = this.active(profileId); } catch { /* Failed qualification remains inactive. */ }
    const ownsIssuer = Boolean(state.issuer && state.issuerProfileId === profileId);
    // An already-imported, signed grant can explain why access stopped without
    // reviving it. Never infer this from an arbitrary USB file or another
    // profile/device, and never return the grant or its signing material.
    const imported = state.imported;
    const issuerId = imported ? developerFingerprint(imported.issuerPublicKey) : null;
    const expiredAt = !grant && imported && issuerId &&
      state.trustedIssuers[issuerId] === imported.issuerPublicKey &&
      this.now() + 5000 >= state.lastSeenAt
      ? imported.grants.filter(candidate =>
          candidate.payload.profileId === profileId &&
          candidate.payload.deviceId === this.options.deviceId &&
          candidate.payload.publicKey === state.device.publicKey &&
          candidate.payload.issuerId === issuerId &&
          candidate.payload.issuedAt <= this.now() &&
          candidate.payload.expiresAt <= this.now() &&
          !state.revoked.includes(candidate.payload.grantId) &&
          verifyDeveloperPayload(candidate.payload, candidate.signature, imported.issuerPublicKey))
        .reduce<number | null>((latest, candidate) =>
          Math.max(latest ?? 0, candidate.payload.expiresAt), null)
      : null;
    return { phase: grant ? "active" : "inactive", issuerInitialized: Boolean(state.issuer), ownsIssuer,
      fingerprint: ownsIssuer ? developerFingerprint(state.issuer!.publicKey) : null,
      expiresAt: grant?.payload.expiresAt ?? null, expiredAt,
      issued: ownsIssuer ? state.issued.map(g => ({ grantId: g.payload.grantId, profileId: g.payload.profileId,
        expiresAt: g.payload.expiresAt, revoked: state.revoked.includes(g.payload.grantId) })) : [] };
  }
}
