import { createHash } from 'node:crypto';
import { cp, lstat, mkdir, readFile, readdir, realpath } from 'node:fs/promises';
import path from 'node:path';

const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
export async function verifySolarRuntimeCandidate(root, expectedHash, { releaseMode = false } = {}) {
  if (releaseMode) throw new Error('Solar runtime candidate is not admitted for public release');
  if (!path.isAbsolute(root) || !/^[a-f0-9]{64}$/.test(expectedHash ?? '')) {
    throw new Error('Solar candidate requires an absolute path and pinned manifest SHA-256');
  }
  root = path.resolve(root);
  if ((await lstat(root)).isSymbolicLink() || await realpath(root) !== root) {
    throw new Error('Solar candidate root must not be a symlink');
  }
  const bytes = await readFile(path.join(root, 'candidate-manifest.json'));
  if (sha256(bytes) !== expectedHash) throw new Error('Solar manifest hash mismatch');
  const manifest = JSON.parse(bytes);
  if (manifest.schemaVersion !== 'solar-runtime-candidate/1' || manifest.platform !== 'win32-x64' ||
      manifest.entry !== 'solar-exporter/solar-exporter.exe' || manifest.scienceRunAllowed !== false ||
      manifest.publicReleaseReady !== false || manifest.cleanWindowsVerified !== false ||
      !Array.isArray(manifest.files) || !manifest.files.length) throw new Error('Invalid solar candidate contract');
  const inventory = new Map();
  for (const item of manifest.files) {
    if (typeof item.path !== 'string' || item.path.includes('\\') ||
        !item.path.split('/').every(part => part && part !== '.' && part !== '..' && !part.includes(':')) ||
        path.isAbsolute(item.path) || !/^[a-f0-9]{64}$/.test(item.sha256 ?? '') ||
        inventory.has(item.path.toLowerCase())) throw new Error('Invalid solar inventory entry');
    inventory.set(item.path.toLowerCase(), item);
  }
  if (!inventory.has(manifest.entry.toLowerCase())) throw new Error('Solar executable not in inventory');
  for (const required of ['requirements.lock.txt', 'install-report.json', 'build.log']) {
    if (!inventory.has(required)) throw new Error(`Solar provenance missing: ${required}`);
  }
  let checked = 0;
  async function visit(directory) {
    for (const name of await readdir(directory)) {
      const file = path.join(directory, name);
      const info = await lstat(file);
      if (info.isSymbolicLink()) throw new Error('Solar candidate symlink rejected');
      if (info.isDirectory()) { await visit(file); continue; }
      if (!info.isFile()) throw new Error('Unsupported solar candidate entry');
      const relative = path.relative(root, file).replaceAll(path.sep, '/');
      if (relative === 'candidate-manifest.json') continue;
      const entry = inventory.get(relative.toLowerCase());
      if (!entry || sha256(await readFile(file)) !== entry.sha256) throw new Error(`Solar payload mismatch: ${relative}`);
      checked++;
    }
  }
  await visit(root);
  if (checked !== inventory.size) throw new Error('Solar candidate inventory has missing files');
  return { root, manifestSha256: expectedHash, checkedFileCount: checked,
    executable: 'bin/solar-exporter/solar-exporter.exe', cleanWindowsVerified: false,
    publicReleaseReady: false, scienceRunAllowed: false };
}

export async function stageSolarRuntimeCandidate(candidate, runtimeRoot) {
  // Copy into a fresh staging tree only. Never merge into an existing binary tree.
  const target = path.join(runtimeRoot, 'bin', 'solar-exporter');
  try { await lstat(target); throw new Error('Solar staging target already exists'); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  await mkdir(path.dirname(target), { recursive: true });
  await cp(path.join(candidate.root, 'solar-exporter'), target,
    { recursive: true, errorOnExist: true, force: false });
  const provenance = path.join(runtimeRoot, 'licenses', 'solar-runtime');
  await mkdir(provenance, { recursive: true });
  for (const name of ['licenses', 'candidate-manifest.json', 'requirements.lock.txt', 'install-report.json', 'build.log']) {
    await cp(path.join(candidate.root, name), path.join(provenance, name),
      { recursive: true, errorOnExist: true, force: false });
  }
  const manifest = JSON.parse(await readFile(path.join(provenance, 'candidate-manifest.json'), 'utf8'));
  if (sha256(await readFile(path.join(provenance, 'candidate-manifest.json'))) !== candidate.manifestSha256) {
    throw new Error('Solar manifest changed during staging');
  }
  for (const item of manifest.files) {
    const staged = item.path.startsWith('solar-exporter/')
      ? path.join(runtimeRoot, 'bin', item.path)
      : path.join(provenance, item.path);
    if (sha256(await readFile(staged)) !== item.sha256) throw new Error('Solar payload changed during staging');
  }
}

export async function verifyStagedSolarRuntime(runtimeRoot, receipt) {
  if (!/^[a-f0-9]{64}$/.test(receipt?.manifestSha256 ?? '') ||
      receipt.scienceRunAllowed !== false || receipt.publicReleaseReady !== false ||
      receipt.cleanWindowsVerified !== false) throw new Error('Invalid staged solar receipt');
  const provenance = path.join(runtimeRoot, 'licenses', 'solar-runtime');
  const manifestBytes = await readFile(path.join(provenance, 'candidate-manifest.json'));
  if (sha256(manifestBytes) !== receipt.manifestSha256) throw new Error('Packed solar manifest mismatch');
  const manifest = JSON.parse(manifestBytes);
  if (!Array.isArray(manifest.files) || manifest.files.length !== receipt.checkedFileCount)
    throw new Error('Packed solar inventory mismatch');
  const expected = new Map();
  for (const item of manifest.files) {
    if (typeof item.path !== 'string' || item.path.includes('\\') || path.isAbsolute(item.path) ||
        !item.path.split('/').every(part => part && part !== '.' && part !== '..' && !part.includes(':')) ||
        !/^[a-f0-9]{64}$/.test(item.sha256 ?? '')) throw new Error('Invalid packed solar path');
    const relative = item.path.startsWith('solar-exporter/') ? `bin/${item.path}` : `licenses/solar-runtime/${item.path}`;
    if (expected.has(relative.toLowerCase())) throw new Error('Duplicate packed solar path');
    expected.set(relative.toLowerCase(), item.sha256);
  }
  let checked = 0;
  async function visit(directory) {
    if ((await lstat(directory)).isSymbolicLink()) throw new Error('Packed solar symlink rejected');
    for (const name of await readdir(directory)) {
      const file = path.join(directory, name); const info = await lstat(file);
      if (info.isSymbolicLink()) throw new Error('Packed solar symlink rejected');
      if (info.isDirectory()) { await visit(file); continue; }
      if (!info.isFile()) throw new Error('Unsupported packed solar entry');
      const relative = path.relative(runtimeRoot, file).replaceAll(path.sep, '/');
      if (relative === 'licenses/solar-runtime/candidate-manifest.json') continue;
      if (sha256(await readFile(file)) !== expected.get(relative.toLowerCase())) throw new Error(`Packed solar payload mismatch: ${relative}`);
      checked++;
    }
  }
  await visit(path.join(runtimeRoot, 'bin', 'solar-exporter')); await visit(provenance);
  if (checked !== expected.size) throw new Error('Packed solar file count mismatch');
  return { checkedFileCount: checked, manifestSha256: receipt.manifestSha256 };
}
