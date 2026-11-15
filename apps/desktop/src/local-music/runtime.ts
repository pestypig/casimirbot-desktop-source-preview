import { createReadStream } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import reference from "../../../../shared/local-music/reference-profile.json";
import demucsReference from "../../../../shared/local-music/reference-demucs.json";

export type MusicRuntime = { root: string; python: string; ace_root: string; ffmpeg: string;
  storage: string; demucs_python?: string; demucs_repo?: string; weightStamps?: Record<string, string> };
export async function fileHash(file: string) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest("hex");
}
const pinned = reference;
export async function verifyMusicRuntime(config: MusicRuntime, weights = true) {
  for (const item of pinned) {
    const file = path.join(config.root, item.path);
    const info = await stat(file);
    const stamp = `${info.size}:${info.mtimeMs}:${info.ctimeMs}`;
    if (!info.isFile() || info.size !== item.bytes) throw Error("runtime_identity_changed");
    if (!weights && item.bytes > 10_000_000 && config.weightStamps?.[item.path] === stamp) continue;
    if (await fileHash(file) !== item.sha256)
      throw Error("runtime_identity_changed");
    (config.weightStamps ??= {})[item.path] = stamp;
  }
  for (const file of [config.python, config.ffmpeg]) if (!(await stat(file)).isFile())
    throw Error("not_configured");
  // Static package inventory is a compatibility check, not permission to execute it.
  const packages = await readFile(path.join(config.root, "installed-packages.txt"), "utf8");
  if (!packages.includes("torch==2.7.1+cu126") || !packages.includes("torchao==0.12.0"))
    throw Error("incompatible_runtime");
}
export async function verifyMusicSeparator(config: MusicRuntime) {
  if (!config.demucs_python || !config.demucs_repo || !(await stat(config.demucs_python)).isFile())
    throw Error("separator_unconfigured");
  for (const item of demucsReference) {
    const file = path.join(config.demucs_repo, item.name);
    if ((await stat(file)).size !== item.bytes || await fileHash(file) !== item.sha256)
      throw Error("separator_identity_changed");
  }
}
