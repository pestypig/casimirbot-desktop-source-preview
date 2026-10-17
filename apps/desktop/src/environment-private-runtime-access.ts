import { createHash } from "node:crypto";
import { privateClockRuntimePolicySchema, PRIVATE_CLOCK_RUNTIME_POLICY_TTL_MS } from "../../../shared/environment-private-runtime";
import { EnvironmentPackageInstallError, validateReviewedPackage } from "./environment-package-archive";
import { capturePrivateInstallContext, NativePrivateInstallError, type PrivateInstallAccessContext } from "./environment-private-access";

export class NativePrivateRuntimeError extends Error {
  constructor(readonly code: string) { super(code); }
}
const deny = (code: string): never => { throw new NativePrivateRuntimeError(code); };
export type PrivateClockRuntimeContext = PrivateInstallAccessContext & Readonly<{
  runtimeProfile: string; policyRevision: string; expiresAt: string;
}>;

/** Current account and explicit runtime policy are necessary, not sufficient:
 * only the qualified native host may combine this with pinned isolated execution.
 * Never forward this account context or the service policy into a package. */
export const capturePrivateClockRuntimeContext = async (
  input: Parameters<typeof capturePrivateInstallContext>[0] & {
    runtimeEnabled: () => boolean; readRuntimePolicy: () => Promise<unknown>;
  }, expected?: PrivateInstallAccessContext,
): Promise<PrivateClockRuntimeContext> => {
  try {
    if (!input.runtimeEnabled()) return deny("private_runtime_disabled");
    const installed = await capturePrivateInstallContext(input, expected);
    const parsed = privateClockRuntimePolicySchema.safeParse(await input.readRuntimePolicy());
    if (!parsed.success) return deny("private_runtime_policy_invalid");
    const current = await input.readAccount(), deviceId = input.readDeviceId();
    if (!current || current.accountType !== "developer" || current.profileId !== installed.account.profileId ||
        current.sessionId !== installed.account.sessionId || deviceId !== installed.deviceId)
      return deny("private_runtime_identity_changed");
    const now = input.now(), policy = parsed.data;
    validateReviewedPackage(input.review, now);
    const issued = Date.parse(policy.issued_at), expires = Date.parse(policy.expires_at);
    if (policy.profile_id !== installed.account.profileId || policy.device_id !== installed.deviceId ||
        policy.artifact_sha256 !== input.review.archiveSha256 || policy.review_revision !== input.review.policyRevision ||
        policy.session_ref !== createHash("sha256").update(installed.account.sessionId).digest("hex") ||
        issued > now.getTime() || expires <= now.getTime() || expires <= issued ||
        expires - issued > PRIVATE_CLOCK_RUNTIME_POLICY_TTL_MS)
      return deny("private_runtime_identity_or_policy_changed");
    if (!input.featureEnabled() || !input.runtimeEnabled()) return deny("private_runtime_disabled");
    return Object.freeze({ ...installed, runtimeProfile: policy.runtime_profile,
      policyRevision: policy.policy_revision, expiresAt: policy.expires_at });
  } catch (error) {
    if (error instanceof NativePrivateRuntimeError || error instanceof NativePrivateInstallError || error instanceof EnvironmentPackageInstallError) throw error;
    return deny("private_runtime_unavailable");
  }
};
