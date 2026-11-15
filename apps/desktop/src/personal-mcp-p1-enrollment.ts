import { randomUUID } from "node:crypto";
import { HELIX_PERSONAL_MCP_FULL_HARNESS_SCOPES,
  matchesPersonalMcpFullHarnessScopes } from
  "../../../shared/personal-mcp-p1-scopes";
import { PersonalMcpCredentialStore } from "./personal-mcp-credential-store";
import { PersonalMcpInstallationKeyStore } from
  "./personal-mcp-installation-key-store";
import { startPersonalMcpP1ApprovalLoopback,
  type PersonalMcpP1ApprovalLoopbackLease } from
  "./personal-mcp-p1-approval-loopback";
import { createPersonalMcpP1HandoffHttpClient,
  type PersonalMcpP1NativeBinding } from "./personal-mcp-p1-handoff-http";
import { createPersonalMcpP1IssueHttpClient } from
  "./personal-mcp-p1-issue-http";
import { createPersonalMcpP1NativeContextReader } from
  "./personal-mcp-p1-native-context";
import { PersonalMcpServiceIdentityStore } from
  "./personal-mcp-service-identity-store";
import { issuePersonalMcpTlsIdentity } from
  "../../../server/services/helix-account/personal-mcp-local-tls";
import type { PersonalMcpCurrentGrant } from
  "../../../server/services/helix-account/personal-mcp-service-admission";
import { personalMcpInitialApprovalTargetRef,
  type PersonalMcpApprovalTarget } from
  "../../../server/services/helix-account/personal-mcp-target-ref";

const DAY_MS = 24 * 60 * 60_000;
const deny = (): never => { throw new Error("personal_mcp_p1_enrollment_required"); };

type EnrollmentBinding = Pick<PersonalMcpP1NativeBinding,
  "profileId" | "sessionId" | "auth0Subject" | "installationId" |
  "deviceId" | "serviceEpoch">;
type CredentialWriter = Pick<PersonalMcpCredentialStore, "write" | "clear">;
type ServiceIdentityWriter = Pick<PersonalMcpServiceIdentityStore, "write" | "clear">;

function matchesBinding(expected: EnrollmentBinding,
  current: PersonalMcpP1NativeBinding): boolean {
  return expected.profileId === current.profileId &&
    expected.sessionId === current.sessionId &&
    expected.auth0Subject === current.auth0Subject &&
    expected.installationId === current.installationId &&
    expected.deviceId === current.deviceId &&
    expected.serviceEpoch === current.serviceEpoch;
}

export async function startPersonalMcpP1Enrollment(input: Readonly<{
  binding: EnrollmentBinding;
  serviceOrigin: string;
  desktopSecret: string;
  onPrepared?: (target: PersonalMcpApprovalTarget) => Promise<void>;
  onGranted: (grant: PersonalMcpCurrentGrant, slotId: string) => Promise<void>;
  onGrantRolledBack?: () => Promise<void>;
  rollbackGrant: (grant: PersonalMcpCurrentGrant,
    target: PersonalMcpApprovalTarget) => Promise<void>;
  keyStore?: PersonalMcpInstallationKeyStore;
  readNativeBinding?: () => Promise<PersonalMcpP1NativeBinding>;
  issueIdentity?: typeof issuePersonalMcpTlsIdentity;
  redeem?: (receiptToken: string, target: PersonalMcpApprovalTarget) => Promise<string>;
  issueGrant?: (claim: string, receiptToken: string,
    target: PersonalMcpApprovalTarget) => Promise<PersonalMcpCurrentGrant>;
  credentialStore?: (slotId: string) => CredentialWriter;
  serviceIdentityStore?: (slotId: string) => ServiceIdentityWriter;
  startApproval?: typeof startPersonalMcpP1ApprovalLoopback;
}>): Promise<PersonalMcpP1ApprovalLoopbackLease> {
  const { binding } = input;
  const keyStore = input.keyStore ?? new PersonalMcpInstallationKeyStore({
    profileId: binding.profileId, auth0Subject: binding.auth0Subject,
    installationId: binding.installationId, deviceId: binding.deviceId,
  });
  if (keyStore.context.profileId !== binding.profileId ||
      keyStore.context.auth0Subject !== binding.auth0Subject ||
      keyStore.context.installationId !== binding.installationId ||
      keyStore.context.deviceId !== binding.deviceId ||
      !await keyStore.read()) return deny();
  const readNativeBinding = input.readNativeBinding ??
    createPersonalMcpP1NativeContextReader({
      ...binding, serviceOrigin: input.serviceOrigin,
      desktopSecret: input.desktopSecret,
    });
  if (!matchesBinding(binding, await readNativeBinding())) return deny();
  const issueIdentity = input.issueIdentity ?? issuePersonalMcpTlsIdentity;
  const client = await issueIdentity("client", new Date(), 31 * DAY_MS);
  const server = await issueIdentity("server", new Date(), 31 * DAY_MS);
  const slotId = randomUUID();
  const target: PersonalMcpApprovalTarget = Object.freeze({
    installationId: binding.installationId, slotId,
    deviceId: binding.deviceId,
    clientFingerprintSha256: client.fingerprintSha256,
    scopes: [...HELIX_PERSONAL_MCP_FULL_HARNESS_SCOPES],
  });
  const targetRef = personalMcpInitialApprovalTargetRef(target);
  const redeem = input.redeem ?? createPersonalMcpP1HandoffHttpClient({
    keyStore, readCurrentNativeBinding: readNativeBinding,
  });
  const issueGrant = input.issueGrant ?? createPersonalMcpP1IssueHttpClient({
    serviceOrigin: input.serviceOrigin, desktopSecret: input.desktopSecret,
    readCurrentNativeBinding: readNativeBinding,
  });
  const credential = (input.credentialStore ??
    (slot => new PersonalMcpCredentialStore(slot)))(slotId);
  const serviceIdentity = (input.serviceIdentityStore ??
    (slot => new PersonalMcpServiceIdentityStore(slot)))(slotId);
  const startApproval = input.startApproval ?? startPersonalMcpP1ApprovalLoopback;
  await input.onPrepared?.(target);
  return startApproval({ auth0Subject: binding.auth0Subject, target,
    onReceipt: async (receiptToken, approvedTarget) => {
      if (personalMcpInitialApprovalTargetRef(approvedTarget) !== targetRef)
        return deny();
      const claim = await redeem(receiptToken, approvedTarget);
      const grant = await issueGrant(claim, receiptToken, approvedTarget);
      try {
        if (!matchesBinding(binding, await readNativeBinding()) ||
            grant.status !== "active" ||
            grant.profileId !== binding.profileId ||
            grant.auth0Subject !== binding.auth0Subject ||
            grant.installationId !== binding.installationId ||
            grant.slotId !== slotId || grant.deviceId !== binding.deviceId ||
            grant.clientFingerprintSha256 !== client.fingerprintSha256 ||
            !matchesPersonalMcpFullHarnessScopes(grant.scopes)) return deny();
        const serviceBinding = {
          profileId: grant.profileId, auth0Subject: grant.auth0Subject,
          installationId: grant.installationId, slotId: grant.slotId,
          deviceId: grant.deviceId,
          recoveryGeneration: grant.recoveryGeneration,
          grantId: grant.grantId, grantRevision: grant.revision,
          clientFingerprintSha256: grant.clientFingerprintSha256,
          scopes: [...grant.scopes],
        };
        await serviceIdentity.write({ binding: serviceBinding,
          grantExpiresAt: grant.expiresAt, server });
        await credential.write({ installationId: binding.installationId,
          profileId: binding.profileId, deviceId: binding.deviceId,
          grant: { auth0Subject: grant.auth0Subject,
            grantId: grant.grantId, revision: grant.revision,
            recoveryGeneration: grant.recoveryGeneration,
            expiresAt: grant.expiresAt },
          client, serverFingerprintSha256: server.fingerprintSha256 });
        await input.onGranted(grant, slotId);
      } catch {
        const cleanup = await Promise.allSettled([
          credential.clear(), serviceIdentity.clear(),
          input.rollbackGrant(grant, approvedTarget),
        ]);
        if (cleanup.some(result => result.status === "rejected")) {
          throw new Error("personal_mcp_p1_cleanup_failed");
        }
        await input.onGrantRolledBack?.().catch(() => {});
        return deny();
      }
    } });
}
