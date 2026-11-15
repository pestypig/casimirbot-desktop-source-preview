import { randomUUID } from "node:crypto";
import { localDeveloperBundleSchema, localDeveloperLeasePayloadSchema } from "../../../shared/local-developer-grant";
import { LocalDeveloperAccess, developerFingerprint, signDeveloperPayload } from "./local-developer-access";
import type { ActiveDesktopAccount } from "./active-account-session";

export const LOCAL_DEVELOPER_ACTIONS = ["inspect", "activate-self", "initialize-issuer", "export-request", "grant-self",
  "issue-grant", "import-grant", "import-revocations", "disable", "revoke", "export-bundle"] as const;
export type LocalDeveloperAction = typeof LOCAL_DEVELOPER_ACTIONS[number];
const recoveryMessages: Record<string, string> = {
  developer_issuer_owner_required: "Create an issuer on this owner profile before issuing grants. A different profile cannot use its signing authority.",
  developer_issuer_bootstrap_denied: "This profile cannot create a developer issuer. Import a signed grant for this installation instead.",
  developer_issuer_already_initialized: "This installation already has an issuer. Use its owning profile; do not replace it.",
  developer_grant_device_or_profile_mismatch: "This grant is for another profile or installation. Export this installation’s request and have the issuer issue a matching grant.",
  developer_signature_invalid: "The USB document signature is invalid. Obtain a fresh signed bundle from your developer issuer.",
  developer_grant_expired_or_invalid_time: "The grant or revocation snapshot is expired or has invalid dates. Request a fresh signed grant; check Windows time.",
  developer_grant_revoked: "This developer grant has been revoked. Only the issuer can issue a new grant.",
  developer_revocation_rollback: "This USB bundle is older than the revocations already imported. Obtain the latest bundle.",
  developer_issuer_not_trusted: "This issuer has not been approved on this installation. Import a matching grant and compare its fingerprint first.",
  developer_clock_rollback: "Windows time moved backwards. Correct the clock before checking developer access again.",
  developer_vault_unavailable: "Windows protected storage is unavailable. Developer keys cannot be stored safely.",
  developer_vault_unreadable: "The protected developer vault could not be read or decrypted on this Windows account. Keep it for recovery; do not delete or regenerate it automatically.",
  developer_vault_schema_invalid: "The protected developer vault decrypted, but its saved format could not be validated. Keep it for recovery; do not delete or regenerate it automatically.",
  developer_vault_key_invalid: "The protected developer vault decrypted, but its installation key pair could not be validated. Keep it for recovery; do not delete or regenerate it automatically.",
  developer_account_changed: "The signed-in profile changed during approval. Review the current profile and start this operation again.",
  developer_account_policy_changed: "The account's base access changed during approval. Review its current access and start this operation again.",
  developer_request_invalid: "The installation request is invalid or older than 24 hours. Ask the recipient to export a fresh request.",
  developer_lease_denied: "The local service rejected the native developer lease. Access is not confirmed; use the matching newly built native app and service.",
  developer_usb_unavailable: "Connect the developer USB drive before activation. No new grant was imported.",
  developer_usb_backup_not_saved: "The signed USB backup was not saved. Developer access was not activated; retry with the USB drive connected.",
  EEXIST: "That USB filename already exists. Choose a new filename; existing documents were not overwritten.",
};
// These are definitive local policy denials, not failures to read the vault.
// Unknown/transport/storage errors leave the last signed lease to expire
// naturally instead of publishing a false sign-out that can revoke a source.
const definitiveGrantLoss = new Set([
  "developer_grant_expired_or_invalid_time",
  "developer_grant_revoked",
  "developer_signature_invalid",
  "developer_issuer_not_trusted",
  "developer_grant_device_or_profile_mismatch",
  "developer_revocation_rollback",
  "developer_clock_rollback",
]);
export class LocalDeveloperAccessController {
  private busy = false;
  private refreshing = false;
  private lastAccount: ActiveDesktopAccount | null = null;
  private lastGrantId: string = randomUUID();
  private lastLeaseAcknowledgedAt: number | null = null;
  private lastRefreshIssue: { at: number; reason: "account_unavailable" | "vault_unavailable" | "lease_publish_failed" } | null = null;
  constructor(private readonly ports: {
    enabled: boolean; vault: LocalDeveloperAccess; deviceId: string;
    nativePrivateKey: string; readAccount: () => Promise<ActiveDesktopAccount>;
    confirm: (title: string, detail: string) => Promise<boolean>;
    readDocument: () => Promise<unknown | null>;
    readTrustedUsbGrantCandidates?: () => Promise<unknown[]>;
    saveDocument: (kind: "request" | "grant", document: object) => Promise<boolean>;
    ensureOwnGrantDestination?: () => Promise<void>;
    saveOwnGrant?: (document: object) => Promise<boolean>;
    publish: (proof: object, account: ActiveDesktopAccount) => Promise<void>;
    now?: () => number;
  }) {}
  private now() { return (this.ports.now ?? Date.now)(); }
  private async publish(account: ActiveDesktopAccount, action: "activate" | "clear", grantId: string, expiresAt?: number) {
    const payload = localDeveloperLeasePayloadSchema.parse({
      schema: "casimir.local_developer_native_lease.v1", action,
      sessionId: account.sessionId, profileId: account.profileId, deviceId: this.ports.deviceId,
      grantId, issuedAt: this.now(), expiresAt: Math.min(expiresAt ?? this.now() + 30000, this.now() + 30000), nonce: randomUUID(),
    });
    await this.ports.publish({ payload, signature: signDeveloperPayload(payload, this.ports.nativePrivateKey) }, account);
  }
  private leaseDiagnostic() {
    return { lastAcknowledgedAt: this.lastLeaseAcknowledgedAt,
      lastRefreshIssue: this.lastRefreshIssue };
  }
  async refresh() {
    if (!this.ports.enabled || this.busy || this.refreshing) return;
    this.refreshing = true;
    try {
      let account: ActiveDesktopAccount | null = null;
      try { account = await this.ports.readAccount(); }
      catch (error) {
        // A failed fetch or temporarily unavailable window is not a sign-out.
        // Clearing on every read failure creates a policy gap and can permanently
        // revoke a room-source binding while the owner is still signed in.
        if (!(error instanceof Error) || error.message !== "developer_account_required") {
          this.lastRefreshIssue = { at: this.now(), reason: "account_unavailable" };
          return;
        }
      }
      if (this.lastAccount && this.lastAccount.sessionId !== account?.sessionId) {
        try { await this.publish(this.lastAccount, "clear", this.lastGrantId); }
        catch { this.lastRefreshIssue = { at: this.now(), reason: "lease_publish_failed" }; }
        this.lastAccount = null;
        this.lastLeaseAcknowledgedAt = null;
      }
      if (!account) return;
      let grant = null;
      let mayReadUsb = false;
      try {
        grant = this.ports.vault.active(account.profileId);
        mayReadUsb = !grant;
      }
      catch (error) {
        if (!definitiveGrantLoss.has(error instanceof Error ? error.message : "")) {
          this.lastRefreshIssue = { at: this.now(), reason: "vault_unavailable" };
          return;
        }
        mayReadUsb = error instanceof Error &&
          (error.message === "developer_grant_expired_or_invalid_time" ||
           error.message === "developer_grant_revoked");
      }
      if (!grant && mayReadUsb && this.ports.readTrustedUsbGrantCandidates) {
        const candidates = await this.ports.readTrustedUsbGrantCandidates().catch(() => []);
        for (const candidate of candidates) {
          try {
            if (this.ports.vault.importRenewalFromTrustedIssuer(candidate, account.profileId)) {
              grant = this.ports.vault.active(account.profileId);
              break;
            }
          } catch { /* Another candidate may be the current signed renewal. */ }
        }
      }
      const previous = this.lastAccount;
      this.lastAccount = account;
      try {
        if (grant) {
          this.lastGrantId = grant.payload.grantId;
          await this.publish(account, "activate", this.lastGrantId, grant.payload.expiresAt);
          this.lastLeaseAcknowledgedAt = this.now();
        } else if (previous) {
          await this.publish(account, "clear", this.lastGrantId);
          this.lastLeaseAcknowledgedAt = null;
        }
      } catch {
        this.lastRefreshIssue = { at: this.now(), reason: "lease_publish_failed" };
      }
    } finally { this.refreshing = false; }
  }
  async invoke(action: unknown, argument?: unknown) {
    if (!this.ports.enabled) return { phase: "unavailable", detail: "Local developer grants are unavailable in this build." };
    if (!LOCAL_DEVELOPER_ACTIONS.includes(action as LocalDeveloperAction) ||
        (action !== "revoke" && argument !== undefined) ||
        (action === "revoke" && (typeof argument !== "string" || !/^[a-f0-9-]{36}$/u.test(argument))))
      return { phase: "unavailable", detail: "Invalid local developer request." };
    if (this.busy) return { phase: "unavailable", detail: "A local developer operation is already running." };
    this.busy = true;
    try {
      const account = await this.ports.readAccount(); const profile = account.profileId;
      const vault = this.ports.vault;
      const sameAccount = async () => {
        const current = await this.ports.readAccount();
        if (current.sessionId !== account.sessionId || current.profileId !== profile) throw Error("developer_account_changed");
        if (current.baseAccountType !== account.baseAccountType) throw Error("developer_account_policy_changed");
      };
      const approve = async (title: string, detail: string) => {
        const approved = await this.ports.confirm(title, detail); await sameAccount(); return approved;
      };
      if (action === "activate-self") {
        const status = vault.status(profile);
        if (status.phase !== "active") {
          if (status.issuerInitialized && !status.ownsIssuer)
            throw Error("developer_issuer_owner_required");
          if (!status.issuerInitialized && account.baseAccountType !== "developer")
            throw Error("developer_issuer_bootstrap_denied");
          if (await approve("Activate private developer access", `Private development build only. Create or reuse this Windows account's protected issuer, issue a 24-hour signed grant for profile ${profile} on this installation, save the public bundle to USB, and activate it here? This does not verify email, pair an AI task, fund a model, or grant game actions.`)) {
            await this.ports.ensureOwnGrantDestination?.();
            await sameAccount();
            if (!status.issuerInitialized) {
              vault.initializeIssuer(profile);
              await sameAccount();
            }
            const bundle = vault.issue(vault.request(profile), profile);
            const saved = await (this.ports.saveOwnGrant?.(bundle) ?? this.ports.saveDocument("grant", bundle));
            await sameAccount();
            if (!saved) throw Error("developer_usb_backup_not_saved");
            vault.import(bundle, profile, developerFingerprint(bundle.issuerPublicKey));
          }
        }
      } else if (action === "initialize-issuer") {
        if (account.baseAccountType !== "developer") throw Error("developer_issuer_bootstrap_denied");
        if (await approve("Create local developer issuer", `Private development build only. Create a protected issuer for profile ${profile}? You will be able to issue 24-hour local developer grants to enrolled installations. This does not verify email or grant game actions. Do not initialize an issuer on a shared or untrusted Windows account.`)) vault.initializeIssuer(profile);
      } else if (action === "export-request") {
        await this.ports.saveDocument("request", vault.request(profile)); await sameAccount();
      } else if (action === "grant-self") {
        if (await approve("Grant local developer access", `Grant this exact profile (${profile}) and installation local developer access for 24 hours and export the signed USB bundle? Native security and environment permissions remain separate.`)) {
          const bundle = vault.issue(vault.request(profile), profile);
          if (await this.ports.saveDocument("grant", bundle)) {
            await sameAccount(); vault.import(bundle, profile, developerFingerprint(bundle.issuerPublicKey));
          }
        }
      } else if (action === "issue-grant") {
        const value = await this.ports.readDocument(); await sameAccount();
        if (value) {
          const request = vault.inspectRequest(value);
          if (await approve("Issue local developer grant", `Request from profile ${request.payload.profileId}, device ${request.payload.deviceId}. Installation key fingerprint: ${developerFingerprint(request.payload.publicKey)}. Confirm the intended person and fingerprint separately. Grant local developer access for 24 hours? No website entitlement or environment effects are granted.`))
            await this.ports.saveDocument("grant", vault.issue(request, profile));
        }
      } else if (action === "import-grant") {
        const value = await this.ports.readDocument(); await sameAccount();
        if (value) {
          const preview = vault.preview(value, profile);
          if (await approve("Import local developer grant", `Profile: ${profile}. Issuer fingerprint: ${preview.issuerId}. ${preview.trusted ? "Previously approved issuer." : "Compare this fingerprint with your trusted developer in person or over a separate trusted channel. Approving pins this issuer for local developer grants."} Expires: ${new Date(preview.expiresAt).toISOString()}. Offline revocation requires importing an updated bundle; the grant expires within 24 hours. Approve developer access on this installation?`))
            vault.import(value, profile, preview.issuerId);
        }
      } else if (action === "import-revocations") {
        const value = await this.ports.readDocument(); await sameAccount();
        if (value) {
          const bundle = localDeveloperBundleSchema.parse(value);
          if (await approve("Import developer revocations", `Apply signed revocations from previously approved issuer ${developerFingerprint(bundle.issuerPublicKey)}? This may end current local developer access.`)) vault.importRevocations(bundle);
        }
      } else if (action === "disable") {
        if (await approve("Disable local developer access", `Disable USB-granted developer access for ${profile} on this installation? Your account and its data will be retained.`)) vault.disable(profile);
      } else if (action === "revoke") {
        if (await approve("Revoke developer grant", `Revoke grant ${argument}? Export and deliver an updated bundle to offline recipients; they cannot receive immediate remote revocation. Their existing grant otherwise expires within 24 hours.`)) vault.revoke(argument as string, profile);
      } else if (action === "export-bundle") {
        await this.ports.saveDocument("grant", vault.bundle(profile)); await sameAccount();
      }
      this.busy = false; await this.refresh();
      await sameAccount();
      const view = vault.status(profile);
      return { ...view, profileRef: profile, deviceRef: this.ports.deviceId,
        nativeLease: this.leaseDiagnostic(), detail: view.phase === "active" ? "Local developer access active on this installation. Account email status is unchanged."
        : view.expiredAt ? "The previously imported USB developer grant expired. Obtain and import a fresh signed grant; the old file cannot restore access."
        : "No active USB developer grant for this profile." };
    } catch (error) {
      this.busy = false; await this.refresh().catch(() => {});
      const code = error instanceof Error ? ((error as NodeJS.ErrnoException).code ?? error.message) : "";
      return { phase: "unavailable", detail: recoveryMessages[code] ??
        "Developer operation denied or unavailable. Check the active profile and use a valid developer JSON document. No access or email verification is inferred." };
    } finally { this.busy = false; }
  }
}
