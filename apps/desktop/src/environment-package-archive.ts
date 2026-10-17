import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";

export const PACKAGE_ARCHIVE_LIMIT = 8 * 1024 * 1024;
export const PACKAGE_EXPANDED_LIMIT = 32 * 1024 * 1024;
export const PACKAGE_FILE_LIMIT = 256;
export const packageHash = (bytes: Buffer | string): string =>
  createHash("sha256").update(bytes).digest("hex");

export class EnvironmentPackageInstallError extends Error {
  constructor(readonly code: string) { super(code); this.name = "EnvironmentPackageInstallError"; }
}
export const packageInstallFail = (code: string): never => { throw new EnvironmentPackageInstallError(code); };

export type ReviewedEnvironmentPackage = Readonly<{
  schema: "casimirbot.environment_package_review.v1";
  packageId: string;
  version: string;
  publisher: string;
  archiveSha256: string;
  files: Readonly<Record<string, string>>;
  entryPoint: string;
  policyRevision: string;
  expiresAt: string;
  platforms: readonly string[];
  minNodeMajor: number;
  privateOnly: true;
}>;

const HEX = /^[a-f0-9]{64}$/;
const RESERVED = /^(con|prn|aux|nul|com[0-9]|lpt[0-9])(?:\.|$)/i;
export const validatePackagePath = (name: string): void => {
  if (!name || name.length > 240 || !/^[a-zA-Z0-9_./-]+$/.test(name) ||
      name.startsWith("/") || name.includes("\\") ||
      name.split("/").some(part => !part || part === "." || part === ".." ||
        part.endsWith(".") || RESERVED.test(part))) packageInstallFail("package_path_invalid");
};

/** Structural identity/inventory only. Never use this as install/run admission.
 * Owner-authorized removal may need to clean up after a review has expired. */
export const validateReviewedPackageIdentity = (review: ReviewedEnvironmentPackage): void => {
  if (!review || typeof review !== "object" || !review.files || typeof review.files !== "object" ||
      Array.isArray(review.files) || !Array.isArray(review.platforms) ||
      review.schema !== "casimirbot.environment_package_review.v1" || review.privateOnly !== true ||
      !/^[a-zA-Z0-9][a-zA-Z0-9._-]{1,159}$/.test(review.packageId) ||
      !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/.test(review.version) ||
      !review.publisher || !review.policyRevision || !HEX.test(review.archiveSha256) ||
      !Number.isFinite(Date.parse(review.expiresAt))) packageInstallFail("package_review_invalid_or_expired");
  const names = Object.keys(review.files);
  if (!names.length || names.length > PACKAGE_FILE_LIMIT ||
      !Object.hasOwn(review.files, review.entryPoint) || !Object.hasOwn(review.files, "LICENSE") ||
      !Object.hasOwn(review.files, "THIRD_PARTY_NOTICES.txt")) packageInstallFail("package_inventory_invalid");
  const folded = new Set<string>();
  for (const name of names) {
    validatePackagePath(name);
    const key = name.toLowerCase();
    if (folded.has(key) || !HEX.test(review.files[name])) packageInstallFail("package_inventory_invalid");
    folded.add(key);
  }
  // A listed regular file cannot also be another file's parent directory.
  for (const key of folded) for (const other of folded) {
    if (key !== other && other.startsWith(`${key}/`)) packageInstallFail("package_inventory_invalid");
  }
};

export const validateReviewedPackage = (review: ReviewedEnvironmentPackage, now = new Date()): void => {
  validateReviewedPackageIdentity(review);
  if (!Number.isFinite(now.getTime()) || now.getTime() >= Date.parse(review.expiresAt))
    packageInstallFail("package_review_invalid_or_expired");
  if (!review.platforms.includes(process.platform) || !Number.isInteger(review.minNodeMajor) ||
      review.minNodeMajor < 20 || Number(process.versions.node.split(".")[0]) < review.minNodeMajor)
    packageInstallFail("package_host_incompatible");
};

const textField = (buffer: Buffer): string => {
  const zero = buffer.indexOf(0);
  if (zero >= 0 && buffer.subarray(zero).some(byte => byte !== 0)) packageInstallFail("package_tar_header_invalid");
  return buffer.subarray(0, zero < 0 ? undefined : zero).toString("ascii");
};
const octal = (buffer: Buffer): number => {
  const value = buffer.toString("ascii").replace(/\0/g, "").trim();
  if (!/^[0-7]+$/.test(value)) packageInstallFail("package_tar_header_invalid");
  const result = Number.parseInt(value, 8);
  if (!Number.isSafeInteger(result)) packageInstallFail("package_tar_header_invalid");
  return result;
};

/** Strict USTAR only. Package bytes are data here: no extraction command/hooks. */
export const verifyEnvironmentPackageArchive = (
  archive: Buffer, review: ReviewedEnvironmentPackage, now = new Date(),
): Map<string, Buffer> => {
  validateReviewedPackage(review, now);
  if (archive.length > PACKAGE_ARCHIVE_LIMIT || packageHash(archive) !== review.archiveSha256) {
    packageInstallFail("package_archive_hash_mismatch");
  }
  let tar: Buffer;
  try { tar = gunzipSync(archive, { maxOutputLength: PACKAGE_EXPANDED_LIMIT }); }
  catch { return packageInstallFail("package_archive_invalid_or_oversized"); }
  if (tar.length % 512 !== 0) packageInstallFail("package_tar_size_invalid");
  const files = new Map<string, Buffer>();
  const folded = new Set<string>();
  let offset = 0;
  while (offset + 512 <= tar.length) {
    const header = tar.subarray(offset, offset + 512);
    if (header.every(byte => byte === 0)) {
      if (offset + 1024 > tar.length || tar.subarray(offset).some(byte => byte !== 0)) {
        packageInstallFail("package_tar_trailer_invalid");
      }
      if (files.size !== Object.keys(review.files).length) packageInstallFail("package_inventory_mismatch");
      return files;
    }
    const checksum = header.reduce((sum, byte, index) => sum + (index >= 148 && index < 156 ? 32 : byte), 0);
    if (octal(header.subarray(148, 156)) !== checksum ||
        header.subarray(257, 263).toString("ascii") !== "ustar\0" ||
        header.subarray(263, 265).toString("ascii") !== "00" ||
        (header[156] !== 0 && header[156] !== 48) ||
        header.subarray(157, 257).some(byte => byte !== 0) ||
        header.subarray(345).some(byte => byte !== 0)) packageInstallFail("package_tar_header_invalid");
    // Reject non-ASCII rather than letting the ASCII decoder mask high bits.
    if (header.subarray(0, 100).some(byte => byte > 127)) packageInstallFail("package_path_invalid");
    const name = textField(header.subarray(0, 100));
    validatePackagePath(name);
    if (folded.has(name.toLowerCase())) packageInstallFail("package_duplicate_path");
    folded.add(name.toLowerCase());
    if (!Object.hasOwn(review.files, name) || files.size >= PACKAGE_FILE_LIMIT) packageInstallFail("package_inventory_mismatch");
    const size = octal(header.subarray(124, 136));
    const start = offset + 512, end = start + size;
    if (end > tar.length || size > PACKAGE_EXPANDED_LIMIT) packageInstallFail("package_tar_size_invalid");
    const bytes = tar.subarray(start, end);
    if (packageHash(bytes) !== review.files[name]) packageInstallFail("package_file_hash_mismatch");
    const next = start + Math.ceil(size / 512) * 512;
    if (next > tar.length || tar.subarray(end, next).some(byte => byte !== 0)) packageInstallFail("package_tar_padding_invalid");
    files.set(name, Buffer.from(bytes)); offset = next;
  }
  return packageInstallFail("package_tar_trailer_invalid");
};
