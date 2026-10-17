import { PRIVATE_INSTALL_POLICY_PATH, PRIVATE_ENVIRONMENT_IDENTITY_PATH, PRIVATE_CLOCK_INSTALL_REVIEW } from "../../../shared/environment-private-install";
import { NativePrivateEnvironmentRemoval } from "./environment-private-removal";
import { parseActiveDesktopAccount } from "./active-account-session";
import { PRIVATE_CLOCK_RUNTIME_POLICY_PATH } from "../../../shared/environment-private-runtime";
import { NativePrivateEnvironmentInstaller } from "./environment-private-install";
import { NativePrivateClockHost } from "./environment-private-clock-host";
import { loadPrivatePreparedClockRuntimeArtifacts } from "./environment-private-runtime-artifacts";
import { PrivateDesktopOwnerError, PrivateEnvironmentDesktopOwner, type PrivateDesktopSessionAccess } from "./environment-private-desktop-owner";

/** Native startup configuration only. Selection is fixed for this app owner;
 * later feature changes can withdraw access, never upgrade an install-only owner.
 * Loading exact reviewed bytes is necessary, not account/execution authority. */
export function createPrivateEnvironmentAppOwner<S extends object>(input: {
  userDataPath: string; deviceId: string; installExecutable: string;
  homeEnabled: () => boolean; runtimeEnabled: () => boolean;
  runtimeDirectory?: string;
  accessForSession: (session: S) => PrivateDesktopSessionAccess;
}) {
  const { userDataPath, deviceId, installExecutable, runtimeDirectory, homeEnabled, runtimeEnabled, accessForSession } = input;
  const selected = homeEnabled() && runtimeEnabled();
  const runtimeAdmitted = () => selected && homeEnabled() && runtimeEnabled();
  const owner = new PrivateEnvironmentDesktopOwner<S>({ accessForSession,
    createRemoval: (access, existingOwner) => new NativePrivateEnvironmentRemoval({
      userDataPath, review: { ...PRIVATE_CLOCK_INSTALL_REVIEW, schema: "casimirbot.environment_package_review.v1", privateOnly: true },
      readDeviceId: () => deviceId,
      readAccount: () => access.readRemovalAccount!(),
      confirm: selection => access.confirmRemoval!(selection),
      stopAndFence: async (target, packageId) => {
        const current = existingOwner();
        // The desktop operation lease excludes concurrent owner construction.
        // With no execution owner there is no process to stop or artifact to load.
        if (!current) return () => {};
        if (!current.installer.acquireMutationFence) throw new PrivateDesktopOwnerError("private_removal_fence_unavailable");
        return current.installer.acquireMutationFence(target, packageId);
      },
    }),
    createOwner: access => {
      if (!selected) return { installer: new NativePrivateEnvironmentInstaller({
        userDataPath, deviceId, executable: installExecutable, electronRunAsNode: true, ...access,
      }) };
      if (!runtimeAdmitted()) throw new PrivateDesktopOwnerError("private_runtime_disabled");
      if (!runtimeDirectory) throw new PrivateDesktopOwnerError("private_clock_runtime_directory_required");
      const artifacts = loadPrivatePreparedClockRuntimeArtifacts(runtimeDirectory);
      const clock = new NativePrivateClockHost({ userDataPath, deviceId,
        runtime: artifacts.runtime, preparedHelper: artifacts.preparedHelper,
        runtimeEnabled: runtimeAdmitted, ...access,
      });
      return { installer: clock.installer, clock };
    },
  });
  return Object.freeze({ owner, runtimeAdmitted });
}

/** The caller binds fetch to the current trusted Electron Session. No renderer
 * URL, credential, identity or artifact field is accepted by this reader. */
export async function readPrivateEnvironmentPolicy(input: {
  origin: string;
  fetch: (url: string, options: RequestInit) => Promise<Pick<Response, "ok" | "json">>;
  kind: "install" | "runtime";
}): Promise<unknown> {
  try {
    const origin = new URL(input.origin);
    if (origin.protocol !== "http:" || origin.hostname !== "127.0.0.1" || !origin.port ||
        origin.origin !== input.origin || origin.username || origin.password)
      throw new Error("invalid_origin");
    const endpoint = input.kind === "install" ? PRIVATE_INSTALL_POLICY_PATH : PRIVATE_CLOCK_RUNTIME_POLICY_PATH;
    const response = await input.fetch(`${origin.origin}${endpoint}`, { method: "GET", cache: "no-store",
      credentials: "include", redirect: "error", signal: AbortSignal.timeout(5000), headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error("unavailable");
    return await response.json();
  } catch {
    throw new PrivateDesktopOwnerError(input.kind === "install"
      ? "private_environment_install_policy_unavailable" : "private_clock_runtime_policy_unavailable");
  }
}

/** Same current-session identity as the account page, without dashboard work.
 * Each caller's existing before/after admission checks still perform a fresh GET. */
export async function readPrivateEnvironmentAccount(input: {
  origin: string; fetch: (url: string, options: RequestInit) => Promise<Pick<Response, "ok" | "json">>;
}) {
  try {
    const origin = new URL(input.origin);
    if (origin.protocol !== "http:" || origin.hostname !== "127.0.0.1" || !origin.port || origin.origin !== input.origin)
      throw Error("invalid_origin");
    const response = await input.fetch(`${origin.origin}${PRIVATE_ENVIRONMENT_IDENTITY_PATH}`, { method: "GET", cache: "no-store",
      credentials: "include", redirect: "error", signal: AbortSignal.timeout(5000), headers: { Accept: "application/json" } });
    if (!response.ok) throw Error("unavailable");
    const account = parseActiveDesktopAccount(await response.json());
    if (!account || account.accountType !== "developer") throw Error("unavailable");
    return account;
  } catch { throw new PrivateDesktopOwnerError("private_environment_account_unavailable"); }
}
