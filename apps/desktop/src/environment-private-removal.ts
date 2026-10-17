import type { ActiveDesktopAccount } from "./active-account-session";
import { EnvironmentPackageInstallError, validateReviewedPackageIdentity, type ReviewedEnvironmentPackage } from "./environment-package-archive";
import { EnvironmentPackageInstallationStore, type EnvironmentPackageOwner, type EnvironmentPackageRemoval } from "./environment-package-installation";

export type PrivateRemovalSelection = Readonly<{
  packageId: string; version: string; artifactSha256: string; installationRef: string;
}>;
export type PrivateRemovalResult =
  | { status: "not_installed" | "cancelled" }
  | { status: "selected"; selection: PrivateRemovalSelection }
  | { status: "removed"; receipt: EnvironmentPackageRemoval }
  | { status: "unavailable"; error: string };
type Context = Readonly<{ account: ActiveDesktopAccount; deviceId: string; generation: number }>;
class RemovalError extends Error {
  constructor(readonly code: string) { super(code); }
}
const deny = (code: string): never => { throw new RemovalError(code); };

/** Trusted native composition only; no IPC is registered here. The caller must
 * provide the EXISTING runtime owner's fence and a current authenticated account
 * reader independent of install/review eligibility. No renderer arguments. */
export class NativePrivateEnvironmentRemoval {
  private readonly review: ReviewedEnvironmentPackage;
  private generation = 0;
  private busy = false;
  constructor(private readonly input: {
    userDataPath: string;
    review: ReviewedEnvironmentPackage;
    readDeviceId: () => string;
    readAccount: () => Promise<ActiveDesktopAccount>;
    confirm: (selection: PrivateRemovalSelection) => Promise<boolean>;
    stopAndFence: (owner: EnvironmentPackageOwner, packageId: string) => Promise<() => void>;
  }) {
    this.review = structuredClone(input.review);
    validateReviewedPackageIdentity(this.review);
    Object.freeze(this.review.files); Object.freeze(this.review.platforms); Object.freeze(this.review);
  }
  /** Native Stop/account invalidation/shutdown must revoke outstanding requests.
   * An old confirmation cannot become valid when the same account returns. */
  invalidate(): void { this.generation++; }

  private async context(generation: number, expected?: Context): Promise<Context> {
    if (this.generation !== generation) deny("private_removal_cancelled");
    const deviceId = this.input.readDeviceId();
    if (typeof deviceId !== "string" || !deviceId || deviceId.length > 160) deny("private_removal_device_invalid");
    const value = await this.input.readAccount();
    if (this.generation !== generation) deny("private_removal_cancelled");
    if (this.input.readDeviceId() !== deviceId) deny("private_removal_identity_changed");
    if (!value || value.accountType !== "developer" || typeof value.profileId !== "string" || !value.profileId ||
        value.profileId.length > 320 || typeof value.sessionId !== "string" || !value.sessionId)
      deny("private_removal_developer_required");
    const account: ActiveDesktopAccount = Object.freeze({ profileId: value.profileId, sessionId: value.sessionId, accountType: value.accountType });
    if (expected && (account.profileId !== expected.account.profileId || account.sessionId !== expected.account.sessionId ||
        deviceId !== expected.deviceId)) deny("private_removal_identity_changed");
    return Object.freeze({ account, deviceId, generation });
  }
  private async operate(remove: boolean): Promise<PrivateRemovalResult> {
    if (this.busy) return { status: "unavailable", error: "private_removal_busy" };
    this.busy = true;
    try {
      const context = await this.context(this.generation);
      const owner = Object.freeze({ profileId: context.account.profileId, deviceId: context.deviceId });
      let confirmed: PrivateRemovalSelection | undefined;
      const authorize = async (target: EnvironmentPackageOwner) => {
        if (target.profileId !== owner.profileId || target.deviceId !== owner.deviceId) deny("private_removal_identity_changed");
        await this.context(context.generation, context);
      };
      const store = new EnvironmentPackageInstallationStore({
        userDataPath: this.input.userDataPath,
        authorize: async () => deny("private_removal_not_install_authority"),
        authorizeRemovalInspection: authorize,
        authorizeRemoval: async (target, review, ref) => {
          if (!confirmed || ref !== confirmed.installationRef || review.packageId !== confirmed.packageId ||
              review.version !== confirmed.version || review.archiveSha256 !== confirmed.artifactSha256)
            deny("private_removal_confirmation_required");
          await authorize(target);
        },
        stopAndFence: (target, packageId) => this.input.stopAndFence(target, packageId),
      });
      const selected = await store.inspectForRemoval(owner, this.review);
      await this.context(context.generation, context);
      if (!selected) return { status: "not_installed" };
      const selection: PrivateRemovalSelection = Object.freeze({ packageId: selected.packageId, version: selected.version,
        artifactSha256: selected.artifactSha256, installationRef: selected.installationRef });
      if (!remove) return { status: "selected", selection };
      const accepted = await this.input.confirm(selection);
      await this.context(context.generation, context);
      if (accepted !== true) return { status: "cancelled" };
      confirmed = selection;
      const receipt = await store.remove(owner, this.review, selection.installationRef);
      return { status: "removed", receipt };
    } catch (error) {
      return { status: "unavailable", error: error instanceof RemovalError || error instanceof EnvironmentPackageInstallError
        ? error.code : "private_removal_unavailable" };
    } finally { this.busy = false; }
  }
  inspect(): Promise<PrivateRemovalResult> { return this.operate(false); }
  remove(): Promise<PrivateRemovalResult> { return this.operate(true); }
}
