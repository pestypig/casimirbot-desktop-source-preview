import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { archiveSupersededPrivateBuilds, commitStagedPrivateBuild, inspectPrivateBuild, inspectPrivateChannel, isTrustedPrivateBuildPath, parsePrivateColdLaunchArguments, parsePrivateHandoffArguments, privateBuildLaunchArguments, reconcileStalePrivateBuild, recordPrivateHandoffFailure, rollbackPrivateBuild, selectPrivateBuild, selectPrivateProfile, stagePrivateBuild, unstagePrivateBuild } from './private-dev-channel.mjs';

test('private build path admits only an immediate child of a trusted root', () => {
  const root = path.resolve('C:/workspace/apps/desktop');
  const external = path.resolve('J:/CasimirBot/private-builds');
  assert.equal(isTrustedPrivateBuildPath(root, path.join(root, 'release-r367'), external), true);
  assert.equal(isTrustedPrivateBuildPath(root, path.join(external, 'release-r368'), external), true);
  assert.equal(isTrustedPrivateBuildPath(root, path.join(external, 'other', 'release-r368'), external), false);
  assert.equal(isTrustedPrivateBuildPath(root, path.join(path.dirname(external), 'release-r368'), external), false);
});

test('handoff CLI reads current, pending, and old PID from distinct arguments', () => {
  assert.deepEqual(parsePrivateHandoffArguments([
    'node', 'private-dev-channel.mjs', 'handoff', 'release-r56', 'release-r57', '20880',
  ]), { currentName: 'release-r56', pendingName: 'release-r57', oldPid: 20880 });
  assert.throws(() => parsePrivateHandoffArguments([
    'node', 'private-dev-channel.mjs', 'handoff', 'release-r56', 'release-r57',
  ]), /private_channel_invalid_handoff_request/u);
});

test('cold launch requires exact current and pending package names', () => {
  assert.deepEqual(parsePrivateColdLaunchArguments([
    'node', 'private-dev-channel.mjs', 'launch-pending',
    'release-r360', 'release-r361',
  ]), { currentName: 'release-r360', pendingName: 'release-r361' });
  for (const args of [
    ['launch-pending', 'release-r360'],
    ['launch-pending', 'release-r360', 'release-r360'],
    ['launch-pending', 'release-r360', 'release-r361', 'extra'],
  ]) assert.throws(() => parsePrivateColdLaunchArguments([
    'node', 'private-dev-channel.mjs', ...args,
  ]), /private_channel_invalid_cold_launch_request/u);
});

const writeFixtureExecutable = (target, marker) => {
  const bytes = Buffer.alloc(10 * 1024 * 1024);
  bytes.write('MZ', 0, 'ascii');
  bytes.writeUInt32LE(128, 0x3c);
  bytes.write('PE\0\0', 128, 'binary');
  bytes.write(marker, 256, 'utf8');
  writeFileSync(target, bytes);
  return target;
};

test('stale private selection reconciles only to a hash-matched build and verified rollback', () => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'casimir-private-reconcile-'));
  try {
    const manifest = path.join(root, '.private-dev-channel.json');
    const packageBuild = (name) => {
      const directory = path.join(root, name, 'win-unpacked');
      mkdirSync(path.join(directory, 'resources', 'runtime'), { recursive: true });
      writeFixtureExecutable(path.join(directory, 'CasimirBot.exe'), name);
      writeFileSync(path.join(directory, 'resources', 'app.asar'), `${name}-asar`);
      writeFileSync(path.join(directory, 'resources', 'runtime', 'runtime-manifest.json'), '{}');
    };
    packageBuild('release-old');
    packageBuild('release-current');
    packageBuild('release-rollback');
    selectPrivateBuild(root, manifest, 'release-old');
    const profile = path.join(root, 'retained-profile');
    mkdirSync(profile);
    selectPrivateProfile(root, manifest, profile);
    const hash = inspectPrivateBuild(root, 'release-current').hashes.exe;
    assert.throws(() => reconcileStalePrivateBuild(root, manifest, 'release-old',
      'release-current', 'release-rollback', hash), /private_channel_reconcile_current_still_valid/u);
    rmSync(path.join(root, 'release-old'), { recursive: true });
    assert.throws(() => reconcileStalePrivateBuild(root, manifest, 'release-wrong',
      'release-current', 'release-rollback', hash), /private_channel_reconcile_request_invalid/u);
    assert.throws(() => reconcileStalePrivateBuild(root, manifest, 'release-old',
      'release-current', 'release-rollback', '0'.repeat(64)), /private_channel_reconcile_exe_hash_mismatch/u);
    assert.equal(readFileSync(manifest, 'utf8').includes('release-old'), true);
    const reconciled = reconcileStalePrivateBuild(root, manifest, 'release-old',
      'release-current', 'release-rollback', hash);
    assert.equal(reconciled.current.name, 'release-current');
    assert.equal(reconciled.rollback.name, 'release-rollback');
    assert.equal(reconciled.profilePath, profile);
    assert.equal(reconciled.reconciliation.from, 'release-old');
    assert.equal(inspectPrivateChannel(root, manifest).current.hashes.exe, hash);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('stale recovery rejects a still-valid externally stored selection', {
  skip: process.platform !== 'win32' || !existsSync('J:\\CasimirBot\\private-builds'),
}, () => {
  const externalRoot = path.resolve('J:\\CasimirBot\\private-builds');
  const root = mkdtempSync(path.join(os.tmpdir(), 'casimir-private-external-'));
  const external = mkdtempSync(path.join(externalRoot, 'release-source-test-'));
  const link = path.join(root, 'release-selected');
  try {
    const makeBuild = (directory) => {
      const unpacked = path.join(directory, 'win-unpacked');
      mkdirSync(path.join(unpacked, 'resources', 'runtime'), { recursive: true });
      writeFixtureExecutable(path.join(unpacked, 'CasimirBot.exe'), path.basename(directory));
      writeFileSync(path.join(unpacked, 'resources', 'app.asar'), 'fixture-asar');
      writeFileSync(path.join(unpacked, 'resources', 'runtime', 'runtime-manifest.json'), '{}');
    };
    makeBuild(external);
    symlinkSync(external, link, 'junction');
    makeBuild(path.join(root, 'release-replacement'));
    makeBuild(path.join(root, 'release-rollback'));
    const manifest = path.join(root, '.private-dev-channel.json');
    selectPrivateBuild(root, manifest, 'release-selected');
    const profile = path.join(root, 'retained-profile');
    mkdirSync(profile);
    selectPrivateProfile(root, manifest, profile);
    const before = readFileSync(manifest);
    const hash = inspectPrivateBuild(root, 'release-replacement').hashes.exe;
    assert.throws(() => reconcileStalePrivateBuild(root, manifest, 'release-selected',
      'release-replacement', 'release-rollback', hash), /private_channel_reconcile_current_still_valid/u);
    assert.deepEqual(readFileSync(manifest), before);
    assert.equal(inspectPrivateChannel(root, manifest).current.name, 'release-selected');
  } finally {
    if (path.dirname(path.resolve(root)) !== path.resolve(os.tmpdir()) ||
        !path.basename(root).startsWith('casimir-private-external-') ||
        path.dirname(path.resolve(external)) !== externalRoot ||
        !path.basename(external).startsWith('release-source-test-')) throw Error('fixture_cleanup_scope_invalid');
    if (existsSync(link)) unlinkSync(link);
    rmSync(root, { recursive: true, force: true });
    rmSync(external, { recursive: true, force: true });
  }
});

test('private channel keeps a stable selection and one verified rollback without modifying either build', () => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'casimir-private-channel-'));
  try {
    const manifest = path.join(root, '.private-dev-channel.json');
    const exe = (name, bytes) => {
      const directory = path.join(root, name, 'win-unpacked');
      mkdirSync(directory, { recursive: true });
      mkdirSync(path.join(directory, 'resources', 'runtime'), { recursive: true });
      writeFileSync(path.join(directory, 'resources', 'app.asar'), `${bytes}-asar`);
      writeFileSync(path.join(directory, 'resources', 'runtime', 'runtime-manifest.json'), '{}');
      const target = path.join(directory, 'CasimirBot.exe');
      return writeFixtureExecutable(target, bytes);
    };
    const firstExe = exe('release-r47', 'old-package');
    const secondExe = exe('release-r48', 'new-package');
    const first = selectPrivateBuild(root, manifest, 'release-r47');
    assert.equal(first.rollback, null);
    const profile = path.join(root, 'retained-profile');
    mkdirSync(profile);
    selectPrivateProfile(root, manifest, profile);
    const second = selectPrivateBuild(root, manifest, 'release-r48');
    assert.equal(second.current.name, 'release-r48');
    assert.equal(second.rollback.name, 'release-r47');
    assert.equal(inspectPrivateChannel(root, manifest).current.executable, secondExe);
    assert.equal(inspectPrivateChannel(root, manifest).profilePath, profile);
    assert.deepEqual(privateBuildLaunchArguments(profile), [`--user-data-dir=${profile}`]);
    rollbackPrivateBuild(root, manifest);
    assert.equal(inspectPrivateChannel(root, manifest).current.executable, firstExe);
    assert.equal(inspectPrivateChannel(root, manifest).profilePath, profile);
    assert.equal(readFileSync(firstExe).toString('utf8', 256, 267), 'old-package');
    assert.equal(readFileSync(secondExe).toString('utf8', 256, 267), 'new-package');
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('private launcher requires an existing explicit profile and does not create one', () => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'casimir-private-channel-'));
  try {
    const manifest = path.join(root, '.private-dev-channel.json');
    const unpacked = path.join(root, 'release-r48', 'win-unpacked');
    mkdirSync(path.join(unpacked, 'resources', 'runtime'), { recursive: true });
    writeFixtureExecutable(path.join(unpacked, 'CasimirBot.exe'), 'exe');
    writeFileSync(path.join(unpacked, 'resources', 'app.asar'), 'asar');
    writeFileSync(path.join(unpacked, 'resources', 'runtime', 'runtime-manifest.json'), '{}');
    selectPrivateBuild(root, manifest, 'release-r48');
    assert.equal(inspectPrivateChannel(root, manifest).profilePath, null);
    assert.throws(() => privateBuildLaunchArguments(null), /private_channel_profile_not_selected/u);
    assert.throws(() => selectPrivateProfile(root, manifest, path.join(root, 'missing-profile')),
      /private_channel_profile_missing_or_invalid/u);
    assert.equal(existsSync(path.join(root, 'missing-profile')), false);
    assert.equal(inspectPrivateChannel(root, manifest).profilePath, null);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('staging keeps the running build selected until an exact verified handoff', () => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'casimir-private-channel-'));
  try {
    const manifest = path.join(root, '.private-dev-channel.json');
    const packageBuild = (name) => {
      const directory = path.join(root, name, 'win-unpacked');
      mkdirSync(path.join(directory, 'resources', 'runtime'), { recursive: true });
      writeFixtureExecutable(path.join(directory, 'CasimirBot.exe'), name);
      writeFileSync(path.join(directory, 'resources', 'app.asar'), `${name}-asar`);
      writeFileSync(path.join(directory, 'resources', 'runtime', 'runtime-manifest.json'), '{}');
    };
    packageBuild('release-r55');
    packageBuild('release-r56');
    selectPrivateBuild(root, manifest, 'release-r55');
    const profile = path.join(root, 'retained-profile');
    mkdirSync(profile);
    selectPrivateProfile(root, manifest, profile);
    stagePrivateBuild(root, manifest, 'release-r56');
    assert.equal(inspectPrivateChannel(root, manifest).current.name, 'release-r55');
    assert.equal(inspectPrivateChannel(root, manifest).pending.name, 'release-r56');
    assert.throws(() => unstagePrivateBuild(root, manifest, 'release-other'),
      /private_channel_pending_changed/u);
    const withdrawn = unstagePrivateBuild(root, manifest, 'release-r56');
    assert.equal(withdrawn.pending, null);
    assert.equal(withdrawn.pendingAt, null);
    assert.equal(withdrawn.current.name, 'release-r55');
    assert.equal(withdrawn.profilePath, profile);
    stagePrivateBuild(root, manifest, 'release-r56');
    assert.deepEqual(archiveSupersededPrivateBuilds(root, manifest, []), []);
    assert.throws(() => commitStagedPrivateBuild(root, manifest, 'release-r54', 'release-r56'),
      /private_channel_handoff_changed/u);
    assert.equal(inspectPrivateChannel(root, manifest).current.name, 'release-r55');
    recordPrivateHandoffFailure(manifest, Error('private_channel_invalid_handoff_request'));
    assert.equal(inspectPrivateChannel(root, manifest).lastHandoffError.code,
      'private_channel_invalid_handoff_request');
    const committed = commitStagedPrivateBuild(root, manifest, 'release-r55', 'release-r56');
    assert.equal(committed.current.name, 'release-r56');
    assert.equal(committed.rollback.name, 'release-r55');
    assert.equal(committed.pending, null);
    assert.equal(committed.lastHandoffError, null);
    assert.equal(committed.profilePath, profile);
    assert.deepEqual(privateBuildLaunchArguments(committed.profilePath), [`--user-data-dir=${profile}`]);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('a changed staged package fails closed without changing the current build', () => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'casimir-private-channel-'));
  try {
    const manifest = path.join(root, '.private-dev-channel.json');
    for (const name of ['release-r55', 'release-r56']) {
      const directory = path.join(root, name, 'win-unpacked');
      mkdirSync(path.join(directory, 'resources', 'runtime'), { recursive: true });
      writeFixtureExecutable(path.join(directory, 'CasimirBot.exe'), name);
      writeFileSync(path.join(directory, 'resources', 'app.asar'), `${name}-asar`);
      writeFileSync(path.join(directory, 'resources', 'runtime', 'runtime-manifest.json'), '{}');
    }
    selectPrivateBuild(root, manifest, 'release-r55');
    const profile = path.join(root, 'retained-profile');
    mkdirSync(profile);
    selectPrivateProfile(root, manifest, profile);
    stagePrivateBuild(root, manifest, 'release-r56');
    writeFileSync(path.join(root, 'release-r56', 'win-unpacked', 'resources', 'app.asar'), 'tampered');
    assert.throws(() => commitStagedPrivateBuild(root, manifest, 'release-r55', 'release-r56'),
      /private_build_hash_changed/u);
    assert.throws(() => unstagePrivateBuild(root, manifest, 'release-r56'),
      /private_build_hash_changed/u);
    const saved = JSON.parse(readFileSync(manifest, 'utf8'));
    assert.equal(saved.current.name, 'release-r55');
    assert.equal(saved.pending.name, 'release-r56');
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('private channel rejects a path escape and a changed package', () => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'casimir-private-channel-'));
  try {
    const manifest = path.join(root, '.private-dev-channel.json');
    assert.throws(() => inspectPrivateBuild(root, '../elsewhere'), /invalid_private_build_name/u);
    const directory = path.join(root, 'release-r48', 'win-unpacked');
    mkdirSync(directory, { recursive: true });
    mkdirSync(path.join(directory, 'resources', 'runtime'), { recursive: true });
    writeFileSync(path.join(directory, 'resources', 'app.asar'), 'asar');
    writeFileSync(path.join(directory, 'resources', 'runtime', 'runtime-manifest.json'), '{}');
    const exe = path.join(directory, 'CasimirBot.exe');
    writeFixtureExecutable(exe, 'one');
    selectPrivateBuild(root, manifest, 'release-r48');
    writeFixtureExecutable(exe, 'changed');
    assert.throws(() => inspectPrivateChannel(root, manifest), /private_build_hash_changed/u);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('private channel refuses a truncated executable even when runtime files exist', () => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'casimir-private-channel-'));
  try {
    const directory = path.join(root, 'release-r52', 'win-unpacked');
    mkdirSync(path.join(directory, 'resources', 'runtime'), { recursive: true });
    writeFileSync(path.join(directory, 'resources', 'app.asar'), 'asar');
    writeFileSync(path.join(directory, 'resources', 'runtime', 'runtime-manifest.json'), '{}');
    writeFileSync(path.join(directory, 'CasimirBot.exe'), 'x');
    const manifest = path.join(root, '.private-dev-channel.json');
    assert.throws(() => selectPrivateBuild(root, manifest, 'release-r52'), /private_build_executable_incomplete/u);
    assert.equal(existsSync(manifest), false);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('private channel refuses a large file without a PE header', () => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'casimir-private-channel-'));
  try {
    const directory = path.join(root, 'release-invalid-pe', 'win-unpacked');
    mkdirSync(path.join(directory, 'resources', 'runtime'), { recursive: true });
    writeFileSync(path.join(directory, 'resources', 'app.asar'), 'asar');
    writeFileSync(path.join(directory, 'resources', 'runtime', 'runtime-manifest.json'), '{}');
    writeFileSync(path.join(directory, 'CasimirBot.exe'), Buffer.alloc(10 * 1024 * 1024));
    assert.throws(() => inspectPrivateBuild(root, 'release-invalid-pe'), /private_build_executable_invalid_pe/u);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('retention archives only an unselected, non-running package and keeps rollback', () => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'casimir-private-channel-'));
  try {
    const manifest = path.join(root, '.private-dev-channel.json');
    for (const name of ['release-r46', 'release-r47', 'release-r48']) {
      const unpacked = path.join(root, name, 'win-unpacked');
      mkdirSync(path.join(unpacked, 'resources', 'runtime'), { recursive: true });
      writeFixtureExecutable(path.join(unpacked, 'CasimirBot.exe'), name);
      writeFileSync(path.join(unpacked, 'resources', 'app.asar'), name);
      writeFileSync(path.join(unpacked, 'resources', 'runtime', 'runtime-manifest.json'), '{}');
    }
    selectPrivateBuild(root, manifest, 'release-r47');
    selectPrivateBuild(root, manifest, 'release-r48');
    const oldExe = path.join(root, 'release-r46', 'win-unpacked', 'CasimirBot.exe');
    assert.throws(() => archiveSupersededPrivateBuilds(root, manifest, [oldExe]),
      /private_build_retention_requires_review/u);
    assert.equal(existsSync(oldExe), true);
    assert.deepEqual(archiveSupersededPrivateBuilds(root, manifest, []), ['release-r46']);
    assert.equal(existsSync(oldExe), false);
    assert.equal(existsSync(path.join(root, 'archived-development-packages', 'release-r46', 'win-unpacked', 'CasimirBot.exe')), true);
    assert.equal(inspectPrivateChannel(root, manifest).current.name, 'release-r48');
    assert.equal(inspectPrivateChannel(root, manifest).rollback.name, 'release-r47');
  } finally { rmSync(root, { recursive: true, force: true }); }
});
