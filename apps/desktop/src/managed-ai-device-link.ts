import { createHash, generateKeyPairSync, randomBytes, sign, createPrivateKey,
  type JsonWebKey as NodeJsonWebKey } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { ProviderCredentialKeyStoragePort } from "./provider-credential-key";
import { managedAiClaimMessage, managedAiRequestMessage,
  MANAGED_AI_NATIVE_STATUS_PATH, MANAGED_AI_NATIVE_REVOKE_PATH,
  MANAGED_AI_NATIVE_TEXT_PATH } from "../../../shared/managed-ai-device-link";

type Pending = { requestId: string; expiresAt: string };
type Grant = { grantId: string; credential: string; expiresAt: string;
  accountDisplayName: string; managedTextAuthorized?: boolean };
type Stored = { version: 1; profileId: string; publicJwk: NodeJsonWebKey;
  privateJwk: NodeJsonWebKey; pending: Pending | null; grant: Grant | null };
export type ManagedAiDeviceLinkView = { phase: "unlinked" | "pending" | "linked" | "unavailable";
  detail: string; expiresAt?: string; fingerprint?: string;
  managedTextAuthorized?: boolean;
  allowance?: { sourceKind: "subscription" | "developer";
    planTier: "ai_5" | "ai_10" | null;
    processorMode: "test" | "live" | "unknown";
    state: "active" | "paused"; remainingMicros: number;
    periodEndsAt: string };
  next?: "connect" | "check" | "disconnect" | "none" };
export type ManagedAiNativeTextAnswer = Readonly<{
  requestId: string; text: string; payer: "casimirbot_managed";
  model: "gpt-6-luna"; inputTokens: number; outputTokens: number;
  remainingMicros: number | null;
}>;
export class ManagedAiNativeTextError extends Error {
  constructor(readonly code: "not_connected" | "text_not_approved" |
    "invalid_request" | "authorization_unavailable" | "allowance_unavailable" |
    "service_unavailable" | "outcome_unconfirmed", readonly requestId?: string) {
    super(code); this.name = "ManagedAiNativeTextError";
  }
}

const PUBLISHER = "https://casimirbot.com";
const requestIdPattern = /^link_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u;
const grantIdPattern = /^grant_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u;
const credentialPattern = /^cbma_[A-Za-z0-9_-]{43}$/u;
const hash = (value: string): string => createHash("sha256").update(value).digest("hex");
const json = async (response: Response): Promise<Record<string, unknown>> =>
  await response.json().catch(() => ({})) as Record<string, unknown>;

/** Main-process only. The renderer receives status, never key material or credentials. */
export class ManagedAiDeviceLinkClient {
  constructor(private readonly input: { userDataPath: string;
    storage: ProviderCredentialKeyStoragePort; fetchImpl?: typeof fetch;
    openExternal?: (url: string) => Promise<void>;
    origin?: string }) {}

  private get origin(): string { return this.input.origin ?? PUBLISHER; }
  private location(profileId: string): string {
    if (!/^[A-Za-z0-9_:.-]{1,320}$/u.test(profileId)) throw Error("invalid_profile");
    return path.join(this.input.userDataPath, "managed-ai-device-links", `${hash(profileId)}.dpapi`);
  }
  private read(profileId: string): Stored | null {
    const file = this.location(profileId);
    if (!existsSync(file)) return null;
    if (!this.input.storage.isEncryptionAvailable()) throw Error("storage_unavailable");
    const bytes = readFileSync(file);
    if (bytes.length > 16_384) throw Error("storage_unavailable");
    const value = JSON.parse(this.input.storage.decryptString(bytes)) as Stored;
    if (value.version !== 1 || value.profileId !== profileId ||
      value.publicJwk?.kty !== "OKP" || value.publicJwk?.crv !== "Ed25519" ||
      value.privateJwk?.kty !== "OKP" || value.privateJwk?.crv !== "Ed25519" ||
      (value.pending && (!requestIdPattern.test(value.pending.requestId) ||
        !Number.isFinite(Date.parse(value.pending.expiresAt)))) ||
      (value.grant && (!grantIdPattern.test(value.grant.grantId) ||
        !credentialPattern.test(value.grant.credential) ||
        typeof value.grant.accountDisplayName !== "string" ||
        value.grant.accountDisplayName.length > 160 ||
        (value.grant.managedTextAuthorized !== undefined &&
          typeof value.grant.managedTextAuthorized !== "boolean") ||
        !Number.isFinite(Date.parse(value.grant.expiresAt))))) throw Error("storage_unavailable");
    createPrivateKey({ key: value.privateJwk, format: "jwk" });
    return value;
  }
  private write(value: Stored): void {
    if (!this.input.storage.isEncryptionAvailable()) throw Error("storage_unavailable");
    const file = this.location(value.profileId);
    mkdirSync(path.dirname(file), { recursive: true });
    const temporary = `${file}.${randomBytes(8).toString("hex")}.tmp`;
    try {
      writeFileSync(temporary, this.input.storage.encryptString(JSON.stringify(value)),
        { flag: "wx", mode: 0o600 });
      renameSync(temporary, file);
    } finally { rmSync(temporary, { force: true }); }
  }
  private publicView(value: Stored | null): ManagedAiDeviceLinkView {
    if (!value) return { phase: "unlinked", next: "connect",
      detail: "Connect this installation to your website account." };
    const fingerprint = hash(JSON.stringify({ crv: "Ed25519", kty: "OKP", x: value.publicJwk.x }));
    if (value.grant) return { phase: "linked",
      detail: `${value.grant.accountDisplayName} connected. Managed AI is not available yet.`,
      expiresAt: value.grant.expiresAt, fingerprint,
      managedTextAuthorized: value.grant.managedTextAuthorized === true };
    if (value.pending && Date.parse(value.pending.expiresAt) > Date.now())
      return { phase: "pending", detail: "Approve this installation in the browser, then return here.",
        expiresAt: value.pending.expiresAt, fingerprint };
    return { phase: "unlinked", next: "connect",
      detail: "The approval request expired. Start a new connection.", fingerprint };
  }
  inspect(profileId: string): ManagedAiDeviceLinkView {
    try { return this.publicView(this.read(profileId)); }
    catch { return { phase: "unavailable", next: "none",
      detail: "Secure device storage is unavailable on this computer." }; }
  }
  private async request(url: string, init: RequestInit = {}, timeoutMs = 10_000): Promise<Response> {
    return await (this.input.fetchImpl ?? fetch)(url, { ...init, redirect: "error",
      signal: AbortSignal.timeout(timeoutMs), cache: "no-store" });
  }
  async start(profileId: string): Promise<ManagedAiDeviceLinkView> {
    if (!this.input.storage.isEncryptionAvailable()) return this.inspect(profileId);
    const pair = generateKeyPairSync("ed25519");
    const value: Stored = { version: 1, profileId,
      publicJwk: pair.publicKey.export({ format: "jwk" }),
      privateJwk: pair.privateKey.export({ format: "jwk" }),
      pending: null, grant: null };
    try {
      const response = await this.request(`${this.origin}/api/managed-ai/device-links`, {
        method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ public_jwk: value.publicJwk, installation_label: "CasimirBot on this computer" }),
      });
      if (response.status === 404) return { phase: "unavailable", next: "none",
        detail: "Website device connection is not enabled yet. Personal and own-key tools remain available." };
      if (!response.ok) throw Error("service_unavailable");
      const body = await json(response);
      if (typeof body.request_id !== "string" || !requestIdPattern.test(body.request_id) ||
        typeof body.expires_at !== "string" || !Number.isFinite(Date.parse(body.expires_at)) ||
        body.key_fingerprint !== hash(JSON.stringify({ crv: "Ed25519", kty: "OKP", x: value.publicJwk.x })))
        throw Error("invalid_response");
      value.pending = { requestId: body.request_id, expiresAt: body.expires_at };
      this.write(value); // Persist key before opening a one-time browser approval.
      await this.input.openExternal?.(`${this.origin}/account/connect?request=${encodeURIComponent(body.request_id)}`);
      return this.publicView(value);
    } catch { return { phase: "unavailable", next: "connect",
      detail: "Could not open website approval. Check your connection and try again." }; }
  }
  async check(profileId: string): Promise<ManagedAiDeviceLinkView> {
    let value: Stored | null;
    try { value = this.read(profileId); } catch { return this.inspect(profileId); }
    if (!value) return this.publicView(null);
    try {
      if (value.pending) {
        if (Date.parse(value.pending.expiresAt) <= Date.now()) return this.publicView(value);
        const response = await this.request(`${this.origin}/api/managed-ai/device-links/${value.pending.requestId}`);
        if (!response.ok) throw Error("service_unavailable");
        const body = await json(response);
        if (body.state !== "approved") return this.publicView(value);
        const signed_at = new Date().toISOString(), nonce = randomBytes(24).toString("base64url");
        const signature = sign(null, Buffer.from(managedAiClaimMessage({ requestId: value.pending.requestId,
          signedAt: signed_at, nonce })), createPrivateKey({ key: value.privateJwk, format: "jwk" }))
          .toString("base64url");
        const claim = await this.request(`${this.origin}/api/managed-ai/device-links/${value.pending.requestId}/claim`, {
          method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ proof: { signed_at, nonce, signature } }),
        });
        if (!claim.ok) throw Error("claim_failed");
        const grant = await json(claim);
        if (typeof grant.grant_id !== "string" || !grantIdPattern.test(grant.grant_id) ||
          typeof grant.credential !== "string" || !credentialPattern.test(grant.credential) ||
          typeof grant.account_display_name !== "string" ||
          !grant.account_display_name.trim() || grant.account_display_name.length > 160 ||
          !["casimir.managed_ai.status",
            "casimir.managed_ai.status casimir.managed_ai.text"].includes(grant.scope as string) ||
          typeof grant.expires_at !== "string" || !Number.isFinite(Date.parse(grant.expires_at)))
          throw Error("invalid_response");
        value = { ...value, pending: null, grant: { grantId: grant.grant_id,
          credential: grant.credential, expiresAt: grant.expires_at,
          accountDisplayName: grant.account_display_name,
          managedTextAuthorized: grant.scope ===
            "casimir.managed_ai.status casimir.managed_ai.text" } };
        this.write(value);
      }
      if (!value.grant) return this.publicView(value);
      const signed_at = new Date().toISOString(), nonce = randomBytes(24).toString("base64url");
      const signature = sign(null, Buffer.from(managedAiRequestMessage({ method: "GET",
        path: MANAGED_AI_NATIVE_STATUS_PATH, bodySha256: hash(""), signedAt: signed_at, nonce })),
      createPrivateKey({ key: value.privateJwk, format: "jwk" })).toString("base64url");
      const status = await this.request(`${this.origin}${MANAGED_AI_NATIVE_STATUS_PATH}`, {
        headers: { Authorization: `Bearer ${value.grant.credential}`,
          "X-Casimir-Proof-Signed-At": signed_at, "X-Casimir-Proof-Nonce": nonce,
          "X-Casimir-Proof-Signature": signature, Accept: "application/json" },
      });
      if (status.status === 401) return { phase: "unavailable", next: "connect",
        detail: "This website connection was revoked or expired. Connect again." };
      const result = await json(status);
      const remoteLink = result.device_link as Record<string, unknown> | undefined;
      if (!status.ok || result.schema !== "casimirbot.managed_ai_status.v1" ||
        result.available !== false || remoteLink?.state !== "linked" ||
        remoteLink.grant_id !== value.grant.grantId ||
        remoteLink.expires_at !== value.grant.expiresAt) throw Error("service_unavailable");
      const preview = result.allowance_preview as Record<string, unknown> | undefined;
      if (preview && (preview.payer !== "casimirbot_managed" ||
          !["subscription", "developer", undefined].includes(preview.source_kind as string | undefined) ||
          !["ai_5", "ai_10", null].includes(preview.plan_tier as string | null) ||
          !["test", "live", "unknown"].includes(preview.processor_mode as string) ||
          !["active", "paused"].includes(preview.state as string) ||
          !Number.isSafeInteger(preview.remaining_micros) ||
          (preview.remaining_micros as number) < 0 ||
          typeof preview.period_ends_at !== "string" ||
          !Number.isFinite(Date.parse(preview.period_ends_at))))
        throw Error("service_unavailable");
      return { ...this.publicView(value), ...(preview ? { allowance: {
        sourceKind: preview.source_kind === "developer" ? "developer" as const : "subscription" as const,
        planTier: preview.plan_tier as "ai_5" | "ai_10" | null,
        processorMode: preview.processor_mode as "test" | "live" | "unknown",
        state: preview.state as "active" | "paused",
        remainingMicros: preview.remaining_micros as number,
        periodEndsAt: preview.period_ends_at as string,
      } } : {}) };
    } catch { return { phase: "unavailable", next: "check",
      detail: "Could not verify this website connection. Try again when the domain is reachable." }; }
  }
  /** One stateless, explicitly requested answer. This host never exposes its
   * device credential to the renderer or falls back to a personal key. */
  async answer(profileId: string, prompt: string): Promise<ManagedAiNativeTextAnswer> {
    let value: Stored | null;
    try { value = this.read(profileId); }
    catch { throw new ManagedAiNativeTextError("not_connected"); }
    if (!value?.grant || Date.parse(value.grant.expiresAt) <= Date.now())
      throw new ManagedAiNativeTextError("not_connected");
    if (value.grant.managedTextAuthorized !== true)
      throw new ManagedAiNativeTextError("text_not_approved");
    if (typeof prompt !== "string" || !prompt.trim() ||
        Buffer.byteLength(prompt, "utf8") > 4096)
      throw new ManagedAiNativeTextError("invalid_request");
    const requestId = `managed_ai:${crypto.randomUUID()}`;
    const body = JSON.stringify({ prompt, request_id: requestId });
    const signedAt = new Date().toISOString();
    const nonce = randomBytes(24).toString("base64url");
    const signature = sign(null, Buffer.from(managedAiRequestMessage({
      method: "POST", path: MANAGED_AI_NATIVE_TEXT_PATH,
      bodySha256: hash(body), signedAt, nonce,
    })), createPrivateKey({ key: value.privateJwk, format: "jwk" }))
      .toString("base64url");
    let response: Response;
    try {
      response = await this.request(`${this.origin}${MANAGED_AI_NATIVE_TEXT_PATH}`, {
        method: "POST", headers: {
          Authorization: `Bearer ${value.grant.credential}`,
          "Content-Type": "application/json", Accept: "application/json",
          "X-Casimir-Proof-Signed-At": signedAt,
          "X-Casimir-Proof-Nonce": nonce,
          "X-Casimir-Proof-Signature": signature,
        }, body,
      }, 40_000);
    } catch { throw new ManagedAiNativeTextError("outcome_unconfirmed", requestId); }
    if (!response.ok) {
      const code = response.status === 401 ? "authorization_unavailable" :
        response.status === 403 ? "allowance_unavailable" :
        response.status === 404 ? "service_unavailable" : "outcome_unconfirmed";
      throw new ManagedAiNativeTextError(code, requestId);
    }
    let result: Record<string, unknown>;
    try { result = await json(response); }
    catch { throw new ManagedAiNativeTextError("outcome_unconfirmed", requestId); }
    if (result.schema !== "casimirbot.managed_text_turn.v1" ||
        result.requestId !== requestId ||
        result.payer !== "casimirbot_managed" ||
        result.model !== "gpt-6-luna" ||
        typeof result.text !== "string" || !result.text.trim() ||
        result.text.length > 8000 ||
        !Number.isSafeInteger(result.inputTokens) ||
        !Number.isSafeInteger(result.outputTokens) ||
        (result.inputTokens as number) < 0 ||
        (result.outputTokens as number) < 0 ||
        (result.remainingMicros !== null &&
          (!Number.isSafeInteger(result.remainingMicros) ||
           (result.remainingMicros as number) < 0)))
      throw new ManagedAiNativeTextError("outcome_unconfirmed", requestId);
    return { requestId, text: result.text, payer: "casimirbot_managed",
      model: "gpt-6-luna", inputTokens: result.inputTokens as number,
      outputTokens: result.outputTokens as number,
      remainingMicros: result.remainingMicros as number | null };
  }
  async disconnect(profileId: string): Promise<ManagedAiDeviceLinkView> {
    let value: Stored | null;
    try { value = this.read(profileId); }
    catch { return this.inspect(profileId); }
    if (!value?.grant) return this.publicView(value);
    try {
      const signed_at = new Date().toISOString(), nonce = randomBytes(24).toString("base64url");
      const signature = sign(null, Buffer.from(managedAiRequestMessage({ method: "POST",
        path: MANAGED_AI_NATIVE_REVOKE_PATH, bodySha256: hash(""), signedAt: signed_at, nonce })),
      createPrivateKey({ key: value.privateJwk, format: "jwk" })).toString("base64url");
      const response = await this.request(`${this.origin}${MANAGED_AI_NATIVE_REVOKE_PATH}`, {
        method: "POST", headers: { Authorization: `Bearer ${value.grant.credential}`,
          "X-Casimir-Proof-Signed-At": signed_at, "X-Casimir-Proof-Nonce": nonce,
          "X-Casimir-Proof-Signature": signature, Accept: "application/json" },
      });
      const result = await json(response);
      if (!response.ok || result.schema !== "casimirbot.managed_ai_device_link.v1" ||
        result.state !== "revoked") throw Error("revoke_unavailable");
      rmSync(this.location(profileId), { force: true });
      return { phase: "unlinked", next: "connect",
        detail: "This installation is disconnected and its website grant was revoked." };
    } catch { return { phase: "unavailable", next: "disconnect",
      detail: "Could not confirm revocation. This installation's connection is still stored; try again or revoke it on the website." }; }
  }
}
