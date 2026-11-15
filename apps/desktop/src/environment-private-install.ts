import { PRIVATE_CLOCK_INSTALL_REVIEW } from "../../../shared/environment-private-install";
import predecessorReview from "../environment-packages/system-clock/reviewed-private.json";
import { EnvironmentPackageInstallationStore, type EnvironmentPackageOwner } from "./environment-package-installation";
import { EnvironmentClockSupervisor } from "./environment-clock-supervisor";
import { EnvironmentPackageInstallError, type ReviewedEnvironmentPackage } from "./environment-package-archive";
import type { ActiveDesktopAccount } from "./active-account-session";
import type { PrivateEnvironmentState } from "../../../shared/desktop-environment-home";

import { capturePrivateInstallContext, NativePrivateInstallError, type PrivateInstallAccessContext as Context } from "./environment-private-access";

const deny = (code: string): never => { throw new NativePrivateInstallError(code); };

/** Native-main only. No renderer values enter identity, review or file selection. */
export class NativePrivateEnvironmentInstaller {
  private readonly predecessor: ReviewedEnvironmentPackage = {
    ...structuredClone(predecessorReview), schema: "casimirbot.environment_package_review.v1", privateOnly: true,
  };
  private readonly review: ReviewedEnvironmentPackage = {
    ...PRIVATE_CLOCK_INSTALL_REVIEW, schema: "casimirbot.environment_package_review.v1", privateOnly: true,
  };
  private readonly supervisor: Pick<EnvironmentClockSupervisor, "acquireMutationFence">;
  constructor(private readonly input: {
    userDataPath: string; deviceId: string; executable: string; electronRunAsNode?: boolean;
    featureEnabled: () => boolean;
    readAccount: () => Promise<ActiveDesktopAccount>;
    readPolicy: () => Promise<unknown>;
    selectArchive: () => Promise<string | null>;
    now?: () => Date;
    // Trusted native composition only: use the runtime's SAME lifecycle owner.
    lifecycle?: Pick<EnvironmentClockSupervisor, "acquireMutationFence">;
  }) {
    this.supervisor = input.lifecycle ?? new EnvironmentClockSupervisor({ executable: input.executable,
      electronRunAsNode: input.electronRunAsNode, review: this.review,
      resolveEntry: async () => deny("private_runtime_not_qualified"),
      authorize: async () => deny("private_runtime_not_qualified"), now: input.now });
  }
  private state(status: PrivateEnvironmentState["status"], extra: Partial<PrivateEnvironmentState> = {}): PrivateEnvironmentState {
    return { schema: "casimirbot.private_environment_state.v1", packageId: this.review.packageId,
      version: this.review.version, status, installAvailable: status !== "unavailable",
      artifactSha256: this.review.archiveSha256,
      runtimeAvailable: false, connected: false, granted: false, ...extra };
  }
  private failure(error: unknown): PrivateEnvironmentState {
    const code = error instanceof NativePrivateInstallError || error instanceof EnvironmentPackageInstallError
      ? error.code : "private_install_unavailable";
    return this.state("unavailable", { error: code });
  }
  private async context(expected?: Context): Promise<Context> {
    return capturePrivateInstallContext({ review: this.review,
      readDeviceId: () => this.input.deviceId,
      featureEnabled: () => this.input.featureEnabled(),
      readAccount: () => this.input.readAccount(),
      readPolicy: () => this.input.readPolicy(),
      now: () => this.input.now?.() ?? new Date() }, expected);
  }
  private store(context: Context): EnvironmentPackageInstallationStore {
    return new EnvironmentPackageInstallationStore({ userDataPath: this.input.userDataPath,
      now: this.input.now,
      authorize: async owner => {
        if (owner.profileId !== context.account.profileId || owner.deviceId !== context.deviceId) deny("private_install_identity_or_policy_changed");
        await this.context(context);
      },
      stopAndFence: (owner, packageId) => this.supervisor.acquireMutationFence(owner, packageId) });
  }
  /** Cleanup must share the exact execution owner's lifecycle, even after expiry. */
  acquireMutationFence(owner: EnvironmentPackageOwner, packageId: string): Promise<() => void> {
    return this.supervisor.acquireMutationFence(owner, packageId);
  }
  async inspect(): Promise<PrivateEnvironmentState> {
    try {
      const context = await this.context();
      const store = this.store(context);
      const owner = { profileId: context.account.profileId, deviceId: context.deviceId };
      // A review succession changes only the selected metadata for identical
      // verified bytes. It does not renew the old MCP grant or start the clock.
      await store.renewReviewedSelection(owner, this.predecessor, this.review);
      const record = await store.inspect(owner, this.review);
      return this.state(record ? "installed_stopped" : "not_installed", record ? { installationRef: record.installationRef } : {});
    } catch (error) { return this.failure(error); }
  }
  async install(): Promise<PrivateEnvironmentState> {
    try {
      const context = await this.context();
      const archive = await this.input.selectArchive();
      if (archive === null) return { ...await this.inspect(), cancelled: true };
      const record = await this.store(context).install({ profileId: context.account.profileId, deviceId: context.deviceId }, this.review, archive);
      return this.state("installed_stopped", { installationRef: record.installationRef });
    } catch (error) { return this.failure(error); }
  }
}
