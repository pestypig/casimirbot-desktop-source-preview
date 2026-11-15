import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import {
  EnvironmentPackageInstallError, PACKAGE_ARCHIVE_LIMIT, packageHash, packageInstallFail,
  validateReviewedPackage, validateReviewedPackageIdentity, verifyEnvironmentPackageArchive, type ReviewedEnvironmentPackage,
} from "./environment-package-archive";

export type EnvironmentPackageOwner = Readonly<{ profileId: string; deviceId: string }>;
export type EnvironmentPackageInstallation = Readonly<{
  schema: "casimirbot.environment_package_installation.v1";
  installationRef: string;
  profileId: string;
  deviceId: string;
  packageId: string;
  version: string;
  artifactSha256: string;
  policyRevision: string;
  installedAt: string;
  status: "installed_stopped";
  connected: false;
  granted: false;
  runtimeLaunchable: false;
}>;

export type EnvironmentPackageRemoval = Readonly<{
  schema: "casimirbot.environment_package_removal.v1";
  packageId: string; installationRef: string; artifactSha256: string;
  selected: false; codeFilesRemoved: boolean; removedFileCount: number;
  userDataPreserved: true; observationHistoryPreserved: true;
  cleanupError?: "package_removal_cleanup_incomplete";
}>;

const writers = new Set<string>();
const assertPlain = (target: string, directory: boolean): void => {
  let stat: fs.Stats;
  try { stat = fs.lstatSync(target); }
  catch { return packageInstallFail("package_store_unavailable"); }
  if (stat.isSymbolicLink() || (directory ? !stat.isDirectory() : !stat.isFile()) ||
      (!directory && stat.nlink !== 1)) packageInstallFail("package_store_link_or_type_invalid");
};
const within = (root: string, target: string): void => {
  const relative = path.relative(root, target);
  if (!relative || relative.startsWith(`..${path.sep}`) || relative === ".." || path.isAbsolute(relative)) {
    packageInstallFail("package_store_path_invalid");
  }
};
const directory = (root: string, relative: string): string => {
  let current = root;
  assertPlain(current, true);
  for (const part of relative.split(path.sep)) {
    if (!part || part === "." || part === "..") packageInstallFail("package_store_path_invalid");
    current = path.join(current, part); within(root, current);
    if (!fs.existsSync(current)) fs.mkdirSync(current);
    assertPlain(current, true);
    within(root, fs.realpathSync(current));
  }
  return current;
};
const ownerKey = (owner: EnvironmentPackageOwner): string => {
  if (!owner.profileId || owner.profileId.length > 320 || !owner.deviceId || owner.deviceId.length > 160) {
    packageInstallFail("package_owner_invalid");
  }
  return packageHash(JSON.stringify([owner.profileId, owner.deviceId]));
};

/** Native-main single writer. The desktop's app single-instance lock is also
 * required before exposing this store; this is not a multiprocess DB lock. */
export class EnvironmentPackageInstallationStore {
  constructor(private readonly input: {
    userDataPath: string;
    authorize: (owner: EnvironmentPackageOwner, review: ReviewedEnvironmentPackage) => Promise<void>;
    // Separate native current-owner/confirmation admission, not install policy.
    // Omission denies removal; no renderer identity may supply this callback.
    authorizeRemoval?: (owner: EnvironmentPackageOwner, review: ReviewedEnvironmentPackage, installationRef: string) => Promise<void>;
    // Native current-owner lookup only; it never authorizes deletion or runtime.
    authorizeRemovalInspection?: (owner: EnvironmentPackageOwner) => Promise<void>;
    stopAndFence: (owner: EnvironmentPackageOwner, packageId: string) => Promise<() => void>;
    now?: () => Date;
  }) {}

  private root(owner: EnvironmentPackageOwner, packageId: string): string {
    if (!path.isAbsolute(this.input.userDataPath)) packageInstallFail("package_store_path_invalid");
    assertPlain(this.input.userDataPath, true);
    const root = fs.realpathSync(this.input.userDataPath);
    return directory(root, path.join("environment-packages", "v1", ownerKey(owner), packageHash(packageId)));
  }

  private readSelection(root: string, owner: EnvironmentPackageOwner, packageId: string): EnvironmentPackageInstallation | null {
    const pointer = path.join(root, "selected.json");
    if (!fs.existsSync(pointer)) return null;
    assertPlain(pointer, false);
    if (fs.statSync(pointer).size > 8192) packageInstallFail("package_selection_invalid");
    let record: EnvironmentPackageInstallation;
    try { record = JSON.parse(fs.readFileSync(pointer, "utf8")); }
    catch { return packageInstallFail("package_selection_invalid"); }
    if (!record || record.schema !== "casimirbot.environment_package_installation.v1" ||
        record.profileId !== owner.profileId || record.deviceId !== owner.deviceId ||
        record.packageId !== packageId || !/^[a-f0-9]{64}$/.test(record.artifactSha256) ||
        !/^environment_installation:[a-f0-9-]{36}$/.test(record.installationRef) ||
        typeof record.version !== "string" || typeof record.policyRevision !== "string" ||
        !Number.isFinite(Date.parse(record.installedAt)) || record.status !== "installed_stopped" ||
        record.connected !== false || record.granted !== false || record.runtimeLaunchable !== false) {
      packageInstallFail("package_selection_invalid");
    }
    return record;
  }

  private verifyFiles(root: string, review: ReviewedEnvironmentPackage): void {
    assertPlain(root, true);
    const seen: string[] = [];
    const walk = (folder: string) => {
      for (const name of fs.readdirSync(folder)) {
        const file = path.join(folder, name); within(root, file);
        const stat = fs.lstatSync(file);
        if (stat.isSymbolicLink()) packageInstallFail("package_store_link_or_type_invalid");
        const relative = path.relative(root, file).split(path.sep).join("/");
        if (stat.isDirectory()) {
          if (!Object.keys(review.files).some(name => name.startsWith(`${relative}/`))) {
            packageInstallFail("package_installed_bytes_changed");
          }
          walk(file);
        }
        else {
          assertPlain(file, false);
          if (!Object.hasOwn(review.files, relative) || stat.size > 32 * 1024 * 1024 ||
              packageHash(fs.readFileSync(file)) !== review.files[relative]) packageInstallFail("package_installed_bytes_changed");
          seen.push(relative);
        }
      }
    };
    walk(root);
    if (seen.length !== Object.keys(review.files).length) packageInstallFail("package_installed_bytes_changed");
  }

  async inspect(owner: EnvironmentPackageOwner, review: ReviewedEnvironmentPackage): Promise<EnvironmentPackageInstallation | null> {
    owner = { ...owner }; review = structuredClone(review);
    validateReviewedPackage(review, this.input.now?.() ?? new Date());
    await this.input.authorize(owner, review);
    validateReviewedPackage(review, this.input.now?.() ?? new Date());
    const root = this.root(owner, review.packageId);
    const selected = this.readSelection(root, owner, review.packageId);
    if (!selected) return null;
    if (selected.artifactSha256 !== review.archiveSha256 || selected.version !== review.version ||
        selected.policyRevision !== review.policyRevision) {
      packageInstallFail("package_selected_version_mismatch");
    }
    const versions = directory(root, "versions");
    const content = path.join(versions, review.archiveSha256);
    this.verifyFiles(content, review);
    return Object.freeze(selected);
  }

  /** Native-only review succession for identical installed bytes. The old
   * selection is never execution authority; a current owner/policy check,
   * runtime fence and exact installed-file verification precede the pointer
   * update. A changed package or unknown predecessor fails closed. */
  async renewReviewedSelection(
    owner: EnvironmentPackageOwner,
    predecessor: ReviewedEnvironmentPackage,
    successor: ReviewedEnvironmentPackage,
  ): Promise<EnvironmentPackageInstallation | null> {
    owner = Object.freeze({ ...owner });
    predecessor = structuredClone(predecessor);
    successor = structuredClone(successor);
    validateReviewedPackageIdentity(predecessor);
    validateReviewedPackage(successor, this.input.now?.() ?? new Date());
    if (predecessor.policyRevision === successor.policyRevision ||
        predecessor.packageId !== successor.packageId ||
        predecessor.version !== successor.version ||
        predecessor.publisher !== successor.publisher ||
        predecessor.archiveSha256 !== successor.archiveSha256 ||
        predecessor.entryPoint !== successor.entryPoint ||
        predecessor.minNodeMajor !== successor.minNodeMajor ||
        predecessor.privateOnly !== successor.privateOnly ||
        JSON.stringify(predecessor.platforms) !== JSON.stringify(successor.platforms) ||
        JSON.stringify(predecessor.files) !== JSON.stringify(successor.files))
      return packageInstallFail("package_review_successor_mismatch");
    await this.input.authorize(owner, successor);
    const root = this.root(owner, successor.packageId);
    if (writers.has(root)) packageInstallFail("package_install_busy");
    writers.add(root);
    let releaseFence: (() => void) | undefined;
    let pending: string | null = null;
    try {
      const selected = this.readSelection(root, owner, successor.packageId);
      if (!selected) return null;
      if (selected.artifactSha256 !== successor.archiveSha256 ||
          selected.version !== successor.version)
        return packageInstallFail("package_selected_version_mismatch");
      const content = path.join(directory(root, "versions"), successor.archiveSha256);
      this.verifyFiles(content, successor);
      if (selected.policyRevision === successor.policyRevision) return Object.freeze(selected);
      if (selected.policyRevision !== predecessor.policyRevision)
        return packageInstallFail("package_review_predecessor_mismatch");
      releaseFence = await this.input.stopAndFence(owner, successor.packageId);
      if (typeof releaseFence !== "function") packageInstallFail("package_mutation_fence_required");
      await this.input.authorize(owner, successor);
      validateReviewedPackage(successor, this.input.now?.() ?? new Date());
      if (this.root(owner, successor.packageId) !== root ||
          JSON.stringify(this.readSelection(root, owner, successor.packageId)) !== JSON.stringify(selected))
        packageInstallFail("package_selection_changed");
      this.verifyFiles(content, successor);
      const renewed: EnvironmentPackageInstallation = Object.freeze({
        ...selected, policyRevision: successor.policyRevision,
        connected: false, granted: false, runtimeLaunchable: false,
      });
      pending = path.join(root, `.selection-${randomUUID()}.json`);
      fs.writeFileSync(pending, JSON.stringify(renewed) + "\n", { flag: "wx", mode: 0o600 });
      const pointer = path.join(root, "selected.json");
      assertPlain(pointer, false);
      fs.renameSync(pending, pointer);
      pending = null;
      return renewed;
    } finally {
      if (pending) {
        try { assertPlain(pending, false); fs.unlinkSync(pending); } catch { /* An unselected pending file grants nothing. */ }
      }
      writers.delete(root);
      releaseFence?.();
    }
  }

  /** Native cleanup discovery, deliberately independent of install expiry and
   * content integrity. Changed code may be deselected but must be retained. */
  async inspectForRemoval(owner: EnvironmentPackageOwner, review: ReviewedEnvironmentPackage): Promise<EnvironmentPackageInstallation | null> {
    owner = Object.freeze({ ...owner }); review = structuredClone(review);
    validateReviewedPackageIdentity(review);
    if (!this.input.authorizeRemovalInspection) return packageInstallFail("package_removal_authorization_required");
    await this.input.authorizeRemovalInspection(owner);
    const root = this.root(owner, review.packageId);
    if (writers.has(root)) packageInstallFail("package_install_busy");
    const selected = this.readSelection(root, owner, review.packageId);
    if (!selected) return null;
    if (selected.artifactSha256 !== review.archiveSha256 || selected.version !== review.version ||
        selected.policyRevision !== review.policyRevision) packageInstallFail("package_removal_selection_mismatch");
    return Object.freeze(selected);
  }

  async install(owner: EnvironmentPackageOwner, review: ReviewedEnvironmentPackage, archivePath: string): Promise<EnvironmentPackageInstallation> {
    // Copy the reviewed tuple before awaits so caller mutation cannot swap it.
    const frozenReview = structuredClone(review);
    const frozenOwner = { ...owner };
    validateReviewedPackage(frozenReview, this.input.now?.() ?? new Date());
    await this.input.authorize(frozenOwner, frozenReview);
    const root = this.root(frozenOwner, frozenReview.packageId);
    if (writers.has(root)) packageInstallFail("package_install_busy");
    writers.add(root);
    let stage: string | null = null;
    let tempPointer: string | null = null;
    let releaseFence: (() => void) | undefined;
    try {
      assertPlain(archivePath, false);
      if (fs.statSync(archivePath).size > PACKAGE_ARCHIVE_LIMIT) packageInstallFail("package_archive_invalid_or_oversized");
      const files = verifyEnvironmentPackageArchive(fs.readFileSync(archivePath), frozenReview, this.input.now?.() ?? new Date());
      const previous = this.readSelection(root, frozenOwner, frozenReview.packageId);
      // The actual native supervisor must implement this dependency. A receipt
      // alone cannot attest that an old process or grant was stopped.
      const heldFence = await this.input.stopAndFence(frozenOwner, frozenReview.packageId);
      if (typeof heldFence !== "function") packageInstallFail("package_mutation_fence_required");
      releaseFence = heldFence;
      if (this.root(frozenOwner, frozenReview.packageId) !== root) packageInstallFail("package_store_path_invalid");
      const versions = directory(root, "versions");
      const content = path.join(versions, frozenReview.archiveSha256);
      if (fs.existsSync(content)) this.verifyFiles(content, frozenReview);
      else {
        stage = directory(root, `.stage-${randomUUID()}`);
        for (const [relative, bytes] of files) {
          const parent = path.dirname(relative);
          const folder = parent === "." ? stage : directory(stage, parent.split("/").join(path.sep));
          const file = path.join(folder, path.basename(relative)); within(stage, file);
          fs.writeFileSync(file, bytes, { flag: "wx", mode: 0o600 });
        }
        this.verifyFiles(stage, frozenReview);
        fs.renameSync(stage, content); stage = null;
      }
      // Awaited fence/auth work cannot authorize a stale policy or switched
      // account. An orphan content directory never becomes the selected app.
      await this.input.authorize(frozenOwner, frozenReview);
      validateReviewedPackage(frozenReview, this.input.now?.() ?? new Date());
      if (this.root(frozenOwner, frozenReview.packageId) !== root) packageInstallFail("package_store_path_invalid");
      directory(root, "versions");
      this.verifyFiles(content, frozenReview);
      const receipt: EnvironmentPackageInstallation = {
        schema: "casimirbot.environment_package_installation.v1",
        installationRef: previous?.installationRef ?? `environment_installation:${randomUUID()}`,
        profileId: frozenOwner.profileId, deviceId: frozenOwner.deviceId,
        packageId: frozenReview.packageId, version: frozenReview.version,
        artifactSha256: frozenReview.archiveSha256, policyRevision: frozenReview.policyRevision,
        installedAt: previous?.artifactSha256 === frozenReview.archiveSha256 ? previous.installedAt : (this.input.now?.() ?? new Date()).toISOString(),
        status: "installed_stopped", connected: false, granted: false, runtimeLaunchable: false,
      };
      tempPointer = path.join(root, `.selection-${randomUUID()}.json`);
      fs.writeFileSync(tempPointer, JSON.stringify(receipt) + "\n", { flag: "wx", mode: 0o600 });
      // Recheck the scope tree after asynchronous calls, before committing.
      if (this.root(frozenOwner, frozenReview.packageId) !== root) packageInstallFail("package_store_path_invalid");
      const pointer = path.join(root, "selected.json");
      if (fs.existsSync(pointer)) assertPlain(pointer, false);
      fs.renameSync(tempPointer, pointer); tempPointer = null;
      return Object.freeze(receipt);
    } catch (error) {
      if (error instanceof EnvironmentPackageInstallError) throw error;
      throw new EnvironmentPackageInstallError("package_install_failed");
    } finally {
      // Remove only this invocation's staging; never user data or older versions.
      try {
        if (stage) { within(root, stage); assertPlain(stage, true); this.verifyFiles(stage, frozenReview); fs.rmSync(stage, { recursive: true }); }
        if (tempPointer) { within(root, tempPointer); assertPlain(tempPointer, false); fs.unlinkSync(tempPointer); }
      } catch { /* Quarantine incomplete/changed staging; it has no selection. */ }
      writers.delete(root);
      releaseFence?.();
    }
  }

  /** Revokes selection before deleting code. No recursive deletion and no
   * user/history/other-version cleanup. Requires the same runtime fence as install. */
  async remove(owner: EnvironmentPackageOwner, review: ReviewedEnvironmentPackage, installationRef: string): Promise<EnvironmentPackageRemoval> {
    owner = Object.freeze({ ...owner }); review = structuredClone(review);
    validateReviewedPackageIdentity(review);
    Object.freeze(review.files); Object.freeze(review.platforms); Object.freeze(review);
    if (!/^environment_installation:[a-f0-9-]{36}$/.test(installationRef)) packageInstallFail("package_removal_reference_invalid");
    const authorize = this.input.authorizeRemoval;
    if (!authorize) return packageInstallFail("package_removal_authorization_required");
    await authorize(owner, review, installationRef);
    const root = this.root(owner, review.packageId);
    if (writers.has(root)) packageInstallFail("package_install_busy");
    writers.add(root);
    let releaseFence: (() => void) | undefined;
    try {
      const previous = this.readSelection(root, owner, review.packageId);
      if (!previous) return packageInstallFail("package_not_installed");
      if (previous.installationRef !== installationRef || previous.artifactSha256 !== review.archiveSha256 ||
          previous.version !== review.version || previous.policyRevision !== review.policyRevision)
        packageInstallFail("package_removal_selection_mismatch");
      releaseFence = await this.input.stopAndFence(owner, review.packageId);
      if (typeof releaseFence !== "function") packageInstallFail("package_mutation_fence_required");
      await authorize(owner, review, installationRef);
      if (this.root(owner, review.packageId) !== root) packageInstallFail("package_store_path_invalid");
      if (JSON.stringify(this.readSelection(root, owner, review.packageId)) !== JSON.stringify(previous))
        packageInstallFail("package_selection_changed");
      const pointer = path.join(root, "selected.json"), tombstone = path.join(root, `.removed-${randomUUID()}.json`);
      within(root, pointer); within(root, tombstone); assertPlain(pointer, false);
      fs.renameSync(pointer, tombstone);
      // No awaited work after deselection. A crash or deletion failure cannot
      // restore authority: only a newly authorized install creates selected.json.
      let removedFileCount = 0, codeFilesRemoved = false;
      try {
        const versions = directory(root, "versions"), content = path.join(versions, review.archiveSha256);
        within(root, content); this.verifyFiles(content, review);
        const folders = new Set<string>();
        for (const relative of Object.keys(review.files)) {
          if (this.root(owner, review.packageId) !== root) packageInstallFail("package_store_path_invalid");
          directory(root, path.join("versions", review.archiveSha256));
          const parentRelative = path.posix.dirname(relative);
          if (parentRelative !== ".") directory(content, parentRelative.split("/").join(path.sep));
          const file = path.join(content, ...relative.split("/")); within(content, file);
          assertPlain(file, false);
          if (packageHash(fs.readFileSync(file)) !== review.files[relative]) packageInstallFail("package_installed_bytes_changed");
          fs.unlinkSync(file); removedFileCount++;
          let parent = path.dirname(file);
          while (parent !== content) { within(content, parent); folders.add(parent); parent = path.dirname(parent); }
        }
        for (const folder of [...folders].sort((a, b) => b.length - a.length)) { assertPlain(folder, true); fs.rmdirSync(folder); }
        assertPlain(content, true); fs.rmdirSync(content); codeFilesRemoved = true;
      } catch { /* Retain unknown/changed/locked bytes; they are no longer selected. */ }
      return Object.freeze({ schema: "casimirbot.environment_package_removal.v1", packageId: review.packageId,
        installationRef, artifactSha256: review.archiveSha256, selected: false, codeFilesRemoved, removedFileCount,
        userDataPreserved: true, observationHistoryPreserved: true,
        ...(!codeFilesRemoved ? { cleanupError: "package_removal_cleanup_incomplete" as const } : {}) });
    } catch (error) {
      if (error instanceof EnvironmentPackageInstallError) throw error;
      throw new EnvironmentPackageInstallError("package_removal_failed");
    } finally { writers.delete(root); releaseFence?.(); }
  }

  /** Native-main only; caller must hold the matching supervisor lifecycle slot.
   * This verifies storage identity, not runtime or program authorization. */
  async resolveNativeEntry(owner: EnvironmentPackageOwner, review: ReviewedEnvironmentPackage): Promise<{
    entryPath: string; installation: EnvironmentPackageInstallation;
  }> {
    owner = { ...owner }; review = structuredClone(review);
    const installation = await this.inspect(owner, review);
    if (!installation) return packageInstallFail("package_not_installed");
    const root = this.root(owner, review.packageId);
    if (writers.has(root)) packageInstallFail("package_install_busy");
    const selected = this.readSelection(root, owner, review.packageId);
    if (JSON.stringify(selected) !== JSON.stringify(installation)) packageInstallFail("package_selection_changed");
    const versions = directory(root, "versions"), content = path.join(versions, review.archiveSha256);
    this.verifyFiles(content, review);
    return { entryPath: path.join(content, ...review.entryPoint.split("/")), installation };
  }
}
