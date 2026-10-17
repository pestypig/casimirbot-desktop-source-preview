import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { packageHash, validateReviewedPackage, type ReviewedEnvironmentPackage } from "./environment-package-archive";
import type { EnvironmentPackageOwner } from "./environment-package-installation";
import { EnvironmentClockError } from "./environment-clock-supervisor";

const fail = (code: string): never => { throw new EnvironmentClockError(code); };
const RUNTIME_LIMIT = 128 * 1024 * 1024, ENTRY_LIMIT = 1024 * 1024;
const failPath = () => fail("clock_staging_path_invalid");
const plain = (target: string, directory: boolean): fs.Stats => {
  if (!path.isAbsolute(target) || path.resolve(target) !== target) return failPath();
  const stat = fs.lstatSync(target);
  if (stat.isSymbolicLink() || (directory ? !stat.isDirectory() : !stat.isFile() || stat.nlink !== 1)) return failPath();
  for (let parent = path.dirname(target);; parent = path.dirname(parent)) {
    const ancestor = fs.lstatSync(parent);
    if (ancestor.isSymbolicLink() || !ancestor.isDirectory()) return failPath();
    if (path.dirname(parent) === parent) break;
  }
  return stat;
};
const makeDirectory = (target: string) => {
  plain(path.dirname(target), true);
  try { fs.mkdirSync(target); }
  catch (error: any) { if (error.code !== "EEXIST") throw error; }
  plain(target, true);
};

/** Bounded streaming copy/hash; source bytes, not a path label, establish the pin. */
const checkFile = (source: string, expected: string, limit: number, destination?: string): void => {
  plain(source, false);
  const sourceFd = fs.openSync(source, "r"); let destinationFd: number | undefined;
  try {
    const stat = fs.fstatSync(sourceFd);
    if (!stat.isFile() || stat.nlink !== 1 || stat.size < 1 || stat.size > limit) fail("clock_staging_file_invalid");
    if (destination) destinationFd = fs.openSync(destination, "wx", 0o600);
    const hash = createHash("sha256"), buffer = Buffer.allocUnsafe(64 * 1024);
    let total = 0, count: number;
    while ((count = fs.readSync(sourceFd, buffer, 0, buffer.length, null)) !== 0) {
      total += count; if (total > limit) fail("clock_staging_file_invalid");
      hash.update(buffer.subarray(0, count));
      if (destinationFd !== undefined) {
        for (let offset = 0; offset < count;) {
          const written = fs.writeSync(destinationFd, buffer, offset, count - offset);
          if (!written) fail("clock_staging_write_failed");
          offset += written;
        }
      }
    }
    const end = fs.fstatSync(sourceFd);
    if (total !== stat.size || end.size !== stat.size || end.nlink !== 1 || hash.digest("hex") !== expected)
      fail("clock_staging_hash_mismatch");
    plain(source, false);
    if (destinationFd !== undefined) fs.fsyncSync(destinationFd);
  } finally {
    if (destinationFd !== undefined) fs.closeSync(destinationFd);
    fs.closeSync(sourceFd);
  }
};

/** Trusted native single-writer staging, not account admission or an execution
 * grant. No renderer paths/configuration, downloads or package hooks are accepted.
 * Native lease handles protect the published files during actual execution. */
export class EnvironmentClockNativeStaging {
  private readonly review: ReviewedEnvironmentPackage;
  private readonly owner: EnvironmentPackageOwner;
  private readonly runtimePath: string;
  private readonly runtimeSha256: string;
  private readonly userDataPath: string;
  private readonly record: string;
  private readonly directoryKey: string;
  private readonly now: () => Date;

  constructor(input: { userDataPath: string; owner: EnvironmentPackageOwner; review: ReviewedEnvironmentPackage;
    runtimePath: string; runtimeSha256: string; now?: () => Date }) {
    this.review = structuredClone(input.review); this.owner = { ...input.owner };
    this.userDataPath = input.userDataPath; this.runtimePath = input.runtimePath;
    this.runtimeSha256 = input.runtimeSha256; this.now = input.now ?? (() => new Date());
    if (process.platform !== "win32" || !path.isAbsolute(this.userDataPath) || !path.isAbsolute(this.runtimePath) ||
        !/^[a-f0-9]{64}$/.test(this.runtimeSha256) || this.review.packageId !== "com.casimirbot.system.clock" ||
        this.review.entryPoint !== "clock.cjs" || typeof this.owner.profileId !== "string" ||
        !this.owner.profileId || this.owner.profileId.length > 320 || typeof this.owner.deviceId !== "string" ||
        !this.owner.deviceId || this.owner.deviceId.length > 160) fail("clock_staging_configuration_invalid");
    validateReviewedPackage(this.review, this.now());
    this.record = JSON.stringify({ schema: "casimirbot.clock_native_staging.v1",
      ownerRef: packageHash(JSON.stringify([this.owner.profileId, this.owner.deviceId])),
      packageId: this.review.packageId, version: this.review.version, artifactSha256: this.review.archiveSha256,
      policyRevision: this.review.policyRevision, entrySha256: this.review.files[this.review.entryPoint],
      runtimeSha256: this.runtimeSha256 }) + "\n";
    this.directoryKey = packageHash(this.record);
  }

  private verify(root: string): void {
    plain(root, true);
    const receipt = path.join(root, "staging.json");
    if (plain(receipt, false).size > 8192 || fs.readFileSync(receipt, "utf8") !== this.record)
      fail("clock_staging_record_invalid");
    checkFile(path.join(root, "node.exe"), this.runtimeSha256, RUNTIME_LIMIT);
    checkFile(path.join(root, "clock.cjs"), this.review.files[this.review.entryPoint], ENTRY_LIMIT);
    // Lease state belongs to the native recovery owner. Never reset or delete it.
    for (const name of fs.readdirSync(root)) {
      if (!["node.exe", "clock.cjs", "staging.json", "clock-isolation.lock", "clock-isolation.journal"].includes(name) &&
          !/^clock-isolation\.[a-f0-9]{32}\.pending$/.test(name)) fail("clock_staging_inventory_invalid");
      plain(path.join(root, name), false);
    }
  }

  /** Resolve only a completely published, verified lease root. Reuse is read-only;
   * a damaged existing root is denied, never repaired over a possibly live lease. */
  prepare(entryPath: string): string {
    let stage: string | undefined, parent: string | undefined;
    try {
      validateReviewedPackage(this.review, this.now());
      plain(this.userDataPath, true);
      checkFile(entryPath, this.review.files[this.review.entryPoint], ENTRY_LIMIT);
      checkFile(this.runtimePath, this.runtimeSha256, RUNTIME_LIMIT);
      parent = path.join(this.userDataPath, "clock-runtime"); makeDirectory(parent);
      parent = path.join(parent, "v1"); makeDirectory(parent);
      const root = path.join(parent, this.directoryKey);
      if (fs.existsSync(root)) { this.verify(root); return root; }
      stage = fs.mkdtempSync(path.join(parent, ".stage-")); plain(stage, true);
      checkFile(this.runtimePath, this.runtimeSha256, RUNTIME_LIMIT, path.join(stage, "node.exe"));
      checkFile(entryPath, this.review.files[this.review.entryPoint], ENTRY_LIMIT, path.join(stage, "clock.cjs"));
      const receiptFd = fs.openSync(path.join(stage, "staging.json"), "wx", 0o600);
      try { fs.writeFileSync(receiptFd, this.record); fs.fsyncSync(receiptFd); }
      finally { fs.closeSync(receiptFd); }
      this.verify(stage); validateReviewedPackage(this.review, this.now());
      // An existing winner must verify; never replace another published root.
      if (fs.existsSync(root)) { this.verify(root); return root; }
      fs.renameSync(stage, root); stage = undefined;
      this.verify(root); return root;
    } catch (error) {
      if (error instanceof EnvironmentClockError) throw error;
      // Do not expose host paths, OS diagnostics or package-controlled text.
      return fail("clock_staging_unavailable");
    } finally {
      if (stage && parent) {
        // Only this invocation's unpublished fixed-name files may be cleaned.
        // Unexpected additions/link changes retain the stage for investigation.
        try {
          if (path.dirname(stage) !== parent || !path.basename(stage).startsWith(".stage-")) failPath();
          plain(stage, true);
          const names = fs.readdirSync(stage);
          if (names.some(name => !["node.exe", "clock.cjs", "staging.json"].includes(name))) failPath();
          for (const name of names) plain(path.join(stage, name), false);
          for (const name of names) fs.unlinkSync(path.join(stage, name));
          fs.rmdirSync(stage);
        } catch { /* Unpublished remnants are never executable selections. */ }
      }
    }
  }
}
