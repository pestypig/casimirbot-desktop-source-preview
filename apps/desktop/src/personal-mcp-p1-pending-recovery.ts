import type { PersonalMcpCurrentGrant } from
  "../../../server/services/helix-account/personal-mcp-service-admission";
import type { PersonalMcpApprovalTarget } from
  "../../../server/services/helix-account/personal-mcp-target-ref";
import type { PersonalMcpCredentialRecord,
  PersonalMcpCredentialStore } from "./personal-mcp-credential-store";
import type { PersonalMcpP1PendingStore } from "./personal-mcp-p1-pending-store";
import type { PersonalMcpServiceIdentityStore } from
  "./personal-mcp-service-identity-store";

const deny = (): never => { throw new Error("personal_mcp_p1_recovery_required"); };

export async function recoverPersonalMcpP1PendingEnrollment(input: Readonly<{
  context: Readonly<{
    profileId: string; auth0Subject: string;
    installationId: string; deviceId: string;
    recoveryGeneration: number; identityBindingRevision: number;
  }>;
  pending: Pick<PersonalMcpP1PendingStore, "read" | "clear">;
  lookup: (target: PersonalMcpApprovalTarget) => Promise<PersonalMcpCurrentGrant | null>;
  credentialStore: (slotId: string) => Pick<PersonalMcpCredentialStore,
    "read" | "clear">;
  serviceIdentityStore: (slotId: string) => Pick<PersonalMcpServiceIdentityStore,
    "read" | "clear">;
  rollback: (grant: PersonalMcpCurrentGrant,
    target: PersonalMcpApprovalTarget) => Promise<void>;
  resume: (credential: PersonalMcpCredentialRecord) => Promise<string>;
  register: (grant: PersonalMcpCurrentGrant, target: PersonalMcpApprovalTarget,
    discoveryPath: string) => Promise<void>;
  assertCurrent: () => Promise<void>;
}>): Promise<"absent" | "cleared" | "reconnected"> {
  await input.assertCurrent();
  const target = await input.pending.read();
  if (!target) return "absent";
  if (target.installationId !== input.context.installationId ||
      target.deviceId !== input.context.deviceId) return deny();
  const credentialStore = input.credentialStore(target.slotId);
  const serviceIdentityStore = input.serviceIdentityStore(target.slotId);
  const retire = async (grant: PersonalMcpCurrentGrant | null) => {
    await input.assertCurrent();
    if (grant) await input.rollback(grant, target);
    await credentialStore.clear();
    await serviceIdentityStore.clear();
    await input.pending.clear(target);
    return "cleared" as const;
  };
  const grant = await input.lookup(target);
  await input.assertCurrent();
  if (!grant) return retire(null);
  if (grant.status !== "active" ||
      grant.profileId !== input.context.profileId ||
      grant.auth0Subject !== input.context.auth0Subject ||
      grant.installationId !== target.installationId ||
      grant.slotId !== target.slotId || grant.deviceId !== target.deviceId ||
      grant.clientFingerprintSha256 !== target.clientFingerprintSha256 ||
      grant.scopes.length !== target.scopes.length ||
      !target.scopes.every(scope => grant.scopes.includes(scope))) return deny();
  if (grant.recoveryGeneration !== input.context.recoveryGeneration ||
      grant.identityBindingRevision !== input.context.identityBindingRevision)
    return retire(grant);
  const credential = await credentialStore.read(input.context);
  const binding = {
    profileId: grant.profileId, auth0Subject: grant.auth0Subject,
    installationId: grant.installationId, slotId: grant.slotId,
    deviceId: grant.deviceId, recoveryGeneration: grant.recoveryGeneration,
    grantId: grant.grantId, grantRevision: grant.revision,
    clientFingerprintSha256: grant.clientFingerprintSha256,
    scopes: [...grant.scopes],
  };
  const identity = credential ? await serviceIdentityStore.read({ binding,
    grantExpiresAt: grant.expiresAt }) : null;
  if (!credential || !identity) {
    return retire(grant);
  }
  if (credential.grant.grantId !== grant.grantId ||
      credential.grant.auth0Subject !== grant.auth0Subject ||
      credential.grant.revision !== grant.revision ||
      credential.grant.recoveryGeneration !== grant.recoveryGeneration ||
      credential.grant.expiresAt !== grant.expiresAt ||
      credential.client.fingerprintSha256 !== grant.clientFingerprintSha256 ||
      credential.serverFingerprintSha256 !== identity.fingerprintSha256)
    return deny();
  await input.assertCurrent();
  const discoveryPath = await input.resume(credential);
  await input.register(grant, target, discoveryPath);
  await input.assertCurrent();
  await input.pending.clear(target);
  return "reconnected";
}
