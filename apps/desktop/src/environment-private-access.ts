import { createHash } from "node:crypto";
import { PRIVATE_INSTALL_DIRECTORY_REVISION, privateInstallPolicySchema } from "../../../shared/environment-private-install";
import { validateReviewedPackage, type ReviewedEnvironmentPackage } from "./environment-package-archive";
import type { ActiveDesktopAccount } from "./active-account-session";

export class NativePrivateInstallError extends Error {
  constructor(readonly code: string) { super(code); }
}
const deny = (code: string): never => { throw new NativePrivateInstallError(code); };
export type PrivateInstallAccessContext = Readonly<{ account: ActiveDesktopAccount; deviceId: string }>;

const snapshot = (account: ActiveDesktopAccount): ActiveDesktopAccount => {
  if (!account || account.accountType !== "developer" || typeof account.sessionId !== "string" || !account.sessionId ||
      typeof account.profileId !== "string" || !account.profileId) return deny("private_install_developer_required");
  return Object.freeze({ accountType: account.accountType, profileId: account.profileId, sessionId: account.sessionId });
};
const sameAccount = (a: ActiveDesktopAccount, b: ActiveDesktopAccount): boolean =>
  a.profileId === b.profileId && a.sessionId === b.sessionId && a.accountType === b.accountType;

/** Install-only admission. This context never authorizes runtime execution. */
export const capturePrivateInstallContext = async (input: {
  review: ReviewedEnvironmentPackage;
  readDeviceId: () => string;
  featureEnabled: () => boolean;
  readAccount: () => Promise<ActiveDesktopAccount>;
  readPolicy: () => Promise<unknown>;
  now: () => Date;
}, expected?: PrivateInstallAccessContext): Promise<PrivateInstallAccessContext> => {
  if (!input.featureEnabled()) return deny("private_install_disabled");
  validateReviewedPackage(input.review, input.now());
  const deviceId = input.readDeviceId();
  // Own an immutable snapshot before the policy read can yield or mutate its source.
  const account = snapshot(await input.readAccount());
  if (expected && (!sameAccount(account, expected.account) || deviceId !== expected.deviceId))
    return deny("private_install_identity_or_policy_changed");
  const parsed = privateInstallPolicySchema.safeParse(await input.readPolicy());
  if (!parsed.success) return deny("private_install_policy_invalid");
  const currentAccount = snapshot(await input.readAccount());
  if (!sameAccount(account, currentAccount) || input.readDeviceId() !== deviceId)
    return deny("private_install_identity_or_policy_changed");
  const now = input.now(), policy = parsed.data;
  validateReviewedPackage(input.review, now);
  if (policy.profile_id !== account.profileId || policy.device_id !== deviceId ||
      policy.session_ref !== createHash("sha256").update(account.sessionId).digest("hex") ||
      policy.policy_revision !== PRIVATE_INSTALL_DIRECTORY_REVISION || Date.parse(policy.expires_at) <= now.getTime())
    return deny("private_install_identity_or_policy_changed");
  if (!input.featureEnabled()) return deny("private_install_disabled");
  return Object.freeze({ account, deviceId });
};
