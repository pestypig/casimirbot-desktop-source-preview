import { createHash } from "node:crypto";
import { closeSync, createReadStream, openSync, readSync } from "node:fs";
import { setupContractPackageSha256, type InstalledPackageHashes } from
  "./signed-installed-package";

const fileSha256 = async (filePath: string): Promise<string> => {
  const digest = createHash("sha256");
  for await (const bytes of createReadStream(filePath)) digest.update(bytes);
  return digest.digest("hex");
};

// Electron treats app.asar as a virtual directory through node:fs. Open its
// archive with that translation disabled, then hash the raw handle after the
// process setting has already been restored.
const archiveSha256 = (filePath: string): string => {
  const electronProcess = process as NodeJS.Process & { noAsar?: boolean };
  const previousNoAsar = electronProcess.noAsar;
  let descriptor: number;
  try {
    if (process.versions.electron) electronProcess.noAsar = true;
    descriptor = openSync(filePath, "r");
  } finally {
    if (process.versions.electron) electronProcess.noAsar = previousNoAsar;
  }
  try {
    const digest = createHash("sha256");
    const buffer = Buffer.allocUnsafe(1024 * 1024);
    for (let count = readSync(descriptor, buffer, 0, buffer.length, null);
      count > 0; count = readSync(descriptor, buffer, 0, buffer.length, null)) {
      digest.update(buffer.subarray(0, count));
    }
    return digest.digest("hex");
  } finally { closeSync(descriptor); }
};

/** Identifies the staged private package; this is not a signing or integrity verdict. */
export async function computeSetupContractPackageIdentity(input: Readonly<{
  executablePath: string;
  appAsarPath: string;
  runtimeManifestPath: string;
}>): Promise<InstalledPackageHashes> {
  const [executableSha256, appAsarSha256, runtimeManifestSha256] = await Promise.all([
    fileSha256(input.executablePath), archiveSha256(input.appAsarPath),
    fileSha256(input.runtimeManifestPath),
  ]);
  const packageSha256 = setupContractPackageSha256({ executableSha256,
    appAsarSha256, runtimeManifestSha256 });
  return { executableSha256, appAsarSha256, runtimeManifestSha256,
    packageSha256 };
}
