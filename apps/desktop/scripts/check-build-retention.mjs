import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = path.resolve(root, '..', '..');
if (process.env.CASIMIR_PRIVATE_LOCAL_MVP_BUILD === '1' ||
    process.env.CASIMIR_LOCAL_DEVELOPER_ACCESS_BUILD === '1') {
  const git = (...args) => execFileSync('git', ['-C', repoRoot, ...args],
    { encoding: 'utf8', windowsHide: true }).trim();
  const branch = git('symbolic-ref', '--quiet', '--short', 'HEAD');
  if (branch !== 'main') {
    throw new Error(`Private developer packages must be built from Git main; current branch is ${branch}`);
  }
  const head = git('rev-parse', 'HEAD');
  const dirtyFiles = git('status', '--porcelain', '--untracked-files=no', '--ignore-submodules=all')
    .split(/\r?\n/u).filter(Boolean).length;
  console.log(`[desktop-source] branch=${branch} head=${head} modified_tracked_files=${dirtyFiles}`);
}
const builds = fs.readdirSync(root, { withFileTypes: true })
  .filter(entry => entry.isDirectory() && entry.name.startsWith('release-'))
  .filter(entry => fs.existsSync(path.join(root, entry.name, 'win-unpacked', 'CasimirBot.exe')))
  .map(entry => entry.name).sort();
console.log(`[desktop-retention] ${builds.length} completed development packages: ${builds.join(', ') || 'none'}`);
if (builds.length >= 3) {
  console.error('Packaging paused: retain the running package and one verified rollback, then recycle superseded development packages before building another. Preserve evidence and the main release directory. This check never deletes files.');
  process.exitCode = 1;
}
