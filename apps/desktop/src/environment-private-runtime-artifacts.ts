import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { z } from "zod";
import reviewedNative from "../environment-packages/system-clock/reviewed-native-runtime.json";
import reviewedPrepared from "../environment-packages/system-clock/reviewed-prepared-runtime.json";
import { PRIVATE_CLOCK_INSTALL_REVIEW } from "../../../shared/environment-private-install";
import { PRIVATE_CLOCK_RUNTIME_PROFILE } from "../../../shared/environment-private-runtime";

export class PrivateRuntimeArtifactError extends Error {
  constructor(readonly code: string) { super(code); }
}
const fail = (code: string): never => { throw new PrivateRuntimeArtifactError(code); };
const sha = z.string().regex(/^[a-f0-9]{64}$/);
const fileSchema = z.object({ sha256: sha, bytes: z.number().int().positive().max(128 * 1024 * 1024) }).strict();
const reviewSchema = z.object({ schema: z.literal("casimirbot.private_clock_runtime_artifact_review.v1"),
  revision: z.string().min(1).max(160), runtimeProfile: z.literal(PRIVATE_CLOCK_RUNTIME_PROFILE),
  platform: z.literal("win32"), arch: z.literal("x64"), validFrom: z.string().datetime(),
  expiresAt: z.literal(PRIVATE_CLOCK_INSTALL_REVIEW.expiresAt),
  clockArchiveSha256: z.literal(PRIVATE_CLOCK_INSTALL_REVIEW.archiveSha256),
  files: z.object({ "node.exe": fileSchema, "clock-bridge.exe": fileSchema }).strict(),
  sourceSha256: z.object({ "EnvironmentClockJob.cs": sha, "EnvironmentClockIsolationLease.cs": sha, "EnvironmentClockBridge.cs": sha }).strict(),
  evidence: z.string().min(1).max(512), privateOnly: z.literal(true), signedRelease: z.literal(false), publicRelease: z.literal(false),
}).strict();

const preparedReviewSchema = z.object({ schema: z.literal("casimirbot.private_clock_prepared_artifact_review.v1"),
  revision: z.string().min(1).max(160), baselineReviewRevision: z.literal(reviewedNative.revision),
  protocol: z.literal(2), admittedUse: z.literal("private-host-validation"),
  validFrom: z.string().datetime(), expiresAt: z.literal(PRIVATE_CLOCK_INSTALL_REVIEW.expiresAt),
  files: z.object({ "clock-prepared-bridge.exe": fileSchema }).strict(),
  sourceSha256: z.object({ "EnvironmentClockJob.cs": sha, "EnvironmentClockIsolationLease.cs": sha, "EnvironmentClockPreparedBridge.cs": sha }).strict(),
  evidence: z.array(z.string().min(1).max(256)).min(1).max(32),
  privateOnly: z.literal(true), signedRelease: z.literal(false), publicRelease: z.literal(false),
}).strict();

const plain = (target: string, directory: boolean): void => {
  if (!path.isAbsolute(target) || path.resolve(target) !== target) fail("private_clock_runtime_path_invalid");
  const stat = fs.lstatSync(target);
  if (stat.isSymbolicLink() || (directory ? !stat.isDirectory() : !stat.isFile() || stat.nlink !== 1))
    fail("private_clock_runtime_path_invalid");
  for (let parent = path.dirname(target);; parent = path.dirname(parent)) {
    const ancestor = fs.lstatSync(parent);
    if (ancestor.isSymbolicLink() || !ancestor.isDirectory()) fail("private_clock_runtime_path_invalid");
    if (path.dirname(parent) === parent) break;
  }
};
const verify = (file: string, expected: z.infer<typeof fileSchema>): void => {
  plain(file, false);
  const fd = fs.openSync(file, "r");
  try {
    const before = fs.fstatSync(fd);
    if (!before.isFile() || before.nlink !== 1 || before.size !== expected.bytes) fail("private_clock_runtime_artifact_changed");
    const hash = createHash("sha256"), buffer = Buffer.allocUnsafe(64 * 1024);
    let count: number, total = 0;
    while ((count = fs.readSync(fd, buffer, 0, buffer.length, null))) {
      total += count;
      if (total > expected.bytes) fail("private_clock_runtime_artifact_changed");
      hash.update(buffer.subarray(0, count));
    }
    const after = fs.fstatSync(fd);
    if (total !== expected.bytes || after.size !== expected.bytes || after.nlink !== 1 || hash.digest("hex") !== expected.sha256)
      fail("private_clock_runtime_artifact_changed");
    plain(file, false);
  } finally { fs.closeSync(fd); }
};

/** Load code-reviewed fixed artifacts, never a directory-provided manifest or
 * launcher. This is private artifact custody, not signing, eligibility or a
 * replacement for the runner/lease's execution-time verification. */
export const loadPrivateClockRuntimeArtifacts = (directory: string, now = new Date()) => {
  try {
    const review = reviewSchema.parse(reviewedNative);
    if (process.platform !== review.platform || process.arch !== review.arch) fail("private_clock_runtime_host_unsupported");
    if (!Number.isFinite(now.getTime()) || now.getTime() < Date.parse(review.validFrom) ||
        now.getTime() >= Date.parse(review.expiresAt)) fail("private_clock_runtime_review_expired");
    plain(directory, true);
    const expectedNames = Object.keys(review.files).sort();
    if (JSON.stringify(fs.readdirSync(directory).sort()) !== JSON.stringify(expectedNames)) fail("private_clock_runtime_inventory_invalid");
    for (const name of expectedNames) verify(path.join(directory, name), review.files[name as keyof typeof review.files]);
    return Object.freeze({ executable: path.join(directory, "node.exe"), sha256: review.files["node.exe"].sha256,
      helperPath: path.join(directory, "clock-bridge.exe"), helperSha256: review.files["clock-bridge.exe"].sha256,
      reviewRevision: review.revision, runtimeProfile: review.runtimeProfile, expiresAt: review.expiresAt });
  } catch (error) {
    if (error instanceof PrivateRuntimeArtifactError) throw error;
    return fail("private_clock_runtime_artifacts_unavailable");
  }
};

/** Explicit private-validation inventory. Never infer prepared mode from a
 * filename or accept a directory's manifest. The caller must pass BOTH runtime
 * and preparedHelper to the host; loading files does not grant execution. */
export const loadPrivatePreparedClockRuntimeArtifacts = (directory: string, now = new Date()) => {
  try {
    const baseline = reviewSchema.parse(reviewedNative), prepared = preparedReviewSchema.parse(reviewedPrepared);
    if (process.platform !== baseline.platform || process.arch !== baseline.arch) fail("private_clock_runtime_host_unsupported");
    if (!Number.isFinite(now.getTime()) || [baseline, prepared].some(review =>
      now.getTime() < Date.parse(review.validFrom) || now.getTime() >= Date.parse(review.expiresAt))) fail("private_clock_runtime_review_expired");
    plain(directory, true);
    const inventory = { ...baseline.files, ...prepared.files }, names = Object.keys(inventory).sort();
    if (JSON.stringify(fs.readdirSync(directory).sort()) !== JSON.stringify(names)) fail("private_clock_runtime_inventory_invalid");
    for (const name of names) verify(path.join(directory, name), inventory[name as keyof typeof inventory]);
    return Object.freeze({
      runtime: Object.freeze({ executable: path.join(directory, "node.exe"), sha256: baseline.files["node.exe"].sha256,
        helperPath: path.join(directory, "clock-bridge.exe"), helperSha256: baseline.files["clock-bridge.exe"].sha256 }),
      preparedHelper: Object.freeze({ path: path.join(directory, "clock-prepared-bridge.exe"), sha256: prepared.files["clock-prepared-bridge.exe"].sha256 }),
      reviewRevision: prepared.revision, baselineReviewRevision: baseline.revision, runtimeProfile: baseline.runtimeProfile,
      protocol: prepared.protocol, admittedUse: prepared.admittedUse, expiresAt: prepared.expiresAt,
    });
  } catch (error) {
    if (error instanceof PrivateRuntimeArtifactError) throw error;
    return fail("private_clock_runtime_artifacts_unavailable");
  }
};
