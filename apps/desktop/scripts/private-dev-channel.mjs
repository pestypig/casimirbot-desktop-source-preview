import { createHash, randomUUID } from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readSync, readdirSync, realpathSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const desktopRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const defaultManifest = path.join(desktopRoot, '.private-dev-channel.json');
const schema = 'casimir.private_dev_channel.v1';
const buildName = /^release-[A-Za-z0-9][A-Za-z0-9.-]*$/u;
const trustedExternalBuildRoot = process.platform === 'win32'
  ? 'J:\\CasimirBot\\private-builds' : null;

export function isTrustedPrivateBuildPath(rootReal, build, externalRoot = trustedExternalBuildRoot) {
  if (build.startsWith(`${rootReal}${path.sep}`) && path.dirname(build) === rootReal)
    return true;
  if (!externalRoot) return false;
  const allowed = path.resolve(externalRoot);
  return build.startsWith(`${allowed}${path.sep}`) && path.dirname(build) === allowed;
}

const sha256 = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');

export function assertPrivateExecutable(executable) {
  // electron-builder may leave a 1-byte placeholder after a failed icon/signing
  // step even though app.asar and the runtime tree have already been staged.
  const size = statSync(executable).size;
  if (size < 10 * 1024 * 1024) throw Error('private_build_executable_incomplete');
  const handle = openSync(executable, 'r');
  try {
    const dos = Buffer.alloc(64);
    if (readSync(handle, dos, 0, dos.length, 0) !== dos.length || dos.toString('ascii', 0, 2) !== 'MZ')
      throw Error('private_build_executable_invalid_pe');
    const peOffset = dos.readUInt32LE(0x3c);
    if (peOffset < dos.length || peOffset > 4096 || peOffset + 4 > size)
      throw Error('private_build_executable_invalid_pe');
    const signature = Buffer.alloc(4);
    if (readSync(handle, signature, 0, signature.length, peOffset) !== signature.length ||
        !signature.equals(Buffer.from([0x50, 0x45, 0, 0])))
      throw Error('private_build_executable_invalid_pe');
  } finally { closeSync(handle); }
}

function verifyProfilePath(value) {
  if (typeof value !== 'string' || !path.isAbsolute(value) || !existsSync(value) || !statSync(value).isDirectory())
    throw Error('private_channel_profile_missing_or_invalid');
  const resolved = realpathSync.native(value);
  if (path.parse(resolved).root === resolved) throw Error('private_channel_profile_too_broad');
  return resolved;
}

export function inspectPrivateBuild(root, name, expected = null) {
  if (typeof name !== 'string' || !buildName.test(name)) throw Error('invalid_private_build_name');
  const rootReal = realpathSync.native(root);
  const build = realpathSync.native(path.join(rootReal, name));
  if (!isTrustedPrivateBuildPath(rootReal, build))
    throw Error('private_build_outside_desktop_root');
  const executable = path.join(build, 'win-unpacked', 'CasimirBot.exe');
  const appAsar = path.join(build, 'win-unpacked', 'resources', 'app.asar');
  const runtimeManifest = path.join(build, 'win-unpacked', 'resources', 'runtime', 'runtime-manifest.json');
  if (![executable, appAsar, runtimeManifest].every(existsSync)) throw Error('private_build_incomplete');
  assertPrivateExecutable(executable);
  const hashes = Object.freeze({ exe: sha256(executable), appAsar: sha256(appAsar),
    runtimeManifest: sha256(runtimeManifest) });
  if (expected !== null && Object.entries(hashes).some(([key, value]) => expected[key] !== value))
    throw Error('private_build_hash_changed');
  return Object.freeze({ name, executable, hashes });
}

const readManifest = (file) => {
  try {
    const value = JSON.parse(readFileSync(file, 'utf8'));
    const validBuild = (item) => item && buildName.test(item.name) && item.hashes &&
      ['exe', 'appAsar', 'runtimeManifest'].every(key => /^[a-f0-9]{64}$/u.test(item.hashes[key]));
    if (value.schema !== schema || !validBuild(value.current) ||
        (value.rollback !== null && !validBuild(value.rollback)) ||
        (value.pending !== undefined && value.pending !== null && !validBuild(value.pending)) ||
        (value.profilePath !== undefined && value.profilePath !== null && typeof value.profilePath !== 'string'))
      throw Error('private_channel_manifest_invalid');
    return value;
  } catch (error) {
    if (error?.code === 'ENOENT') return null;
    throw error;
  }
};

const writeManifest = (file, value) => {
  const temporary = `${file}.tmp-${randomUUID()}`;
  try {
    writeFileSync(temporary, JSON.stringify(value, null, 2), { flag: 'wx' });
    renameSync(temporary, file);
  } catch (error) {
    try { unlinkSync(temporary); } catch { /* preserve original failure */ }
    throw error;
  }
};

function handoffFailureCode(error) {
  const message = error instanceof Error ? error.message : '';
  return /^[a-z][a-z0-9_]{2,79}$/u.test(message) ? message : 'private_channel_handoff_failed';
}

export function recordPrivateHandoffFailure(manifestPath, error) {
  const old = readManifest(manifestPath);
  if (!old) return null;
  const next = { ...old, lastHandoffError: { code: handoffFailureCode(error), at: new Date().toISOString() } };
  writeManifest(manifestPath, next);
  return next.lastHandoffError;
}

export function selectPrivateBuild(root, manifestPath, name) {
  const candidate = inspectPrivateBuild(root, name);
  const old = readManifest(manifestPath);
  if (old?.current.name === name) {
    inspectPrivateBuild(root, name, old.current.hashes);
    return old;
  }
  if (old) inspectPrivateBuild(root, old.current.name, old.current.hashes);
  const next = {
    schema,
    current: { name: candidate.name, hashes: candidate.hashes },
    rollback: old?.current ?? null,
    pending: null,
    lastHandoffError: null,
    profilePath: old?.profilePath ?? null,
    selectedAt: new Date().toISOString(),
  };
  writeManifest(manifestPath, next);
  return next;
}

/** Recover a selected build whose package was archived outside the desktop
 * root. This is deliberately narrower than select: a still-valid selection
 * must use the normal stage/handoff path, and the replacement must match the
 * independently observed running EXE hash. */
export function reconcileStalePrivateBuild(root, manifestPath, expectedOldCurrent,
    currentName, rollbackName, expectedCurrentExeHash) {
  const old = readManifest(manifestPath);
  if (!old || old.current.name !== expectedOldCurrent || old.pending ||
      currentName === rollbackName || !/^[a-f0-9]{64}$/u.test(expectedCurrentExeHash ?? ''))
    throw Error('private_channel_reconcile_request_invalid');
  let currentStillValid = false;
  try {
    inspectPrivateBuild(root, old.current.name, old.current.hashes);
    currentStillValid = true;
  } catch (error) {
    if (error?.code !== 'ENOENT' && error?.message !== 'private_build_outside_desktop_root')
      throw error;
  }
  if (currentStillValid) throw Error('private_channel_reconcile_current_still_valid');
  const profilePath = verifyProfilePath(old.profilePath);
  const current = inspectPrivateBuild(root, currentName);
  const rollback = inspectPrivateBuild(root, rollbackName);
  if (current.hashes.exe !== expectedCurrentExeHash)
    throw Error('private_channel_reconcile_exe_hash_mismatch');
  const next = {
    ...old,
    current: { name: current.name, hashes: current.hashes },
    rollback: { name: rollback.name, hashes: rollback.hashes },
    pending: null,
    pendingAt: null,
    lastHandoffError: null,
    profilePath,
    selectedAt: new Date().toISOString(),
    reconciliation: { from: old.current.name, at: new Date().toISOString() },
  };
  writeManifest(manifestPath, next);
  return next;
}

export function stagePrivateBuild(root, manifestPath, name) {
  const old = readManifest(manifestPath);
  if (!old) throw Error('private_channel_no_selected_build');
  if (!old.profilePath) throw Error('private_channel_profile_not_selected');
  inspectPrivateBuild(root, old.current.name, old.current.hashes);
  if (old.rollback) inspectPrivateBuild(root, old.rollback.name, old.rollback.hashes);
  if (name === old.current.name) throw Error('private_channel_candidate_is_current');
  const candidate = inspectPrivateBuild(root, name);
  const next = { ...old, pending: { name: candidate.name, hashes: candidate.hashes }, lastHandoffError: null,
    pendingAt: new Date().toISOString() };
  writeManifest(manifestPath, next);
  return next;
}

export function unstagePrivateBuild(root, manifestPath, expectedPending) {
  const old = readManifest(manifestPath);
  if (!old?.pending || old.pending.name !== expectedPending)
    throw Error('private_channel_pending_changed');
  inspectPrivateBuild(root, old.current.name, old.current.hashes);
  if (old.rollback) inspectPrivateBuild(root, old.rollback.name, old.rollback.hashes);
  inspectPrivateBuild(root, old.pending.name, old.pending.hashes);
  const next = { ...old, pending: null, pendingAt: null, lastHandoffError: null };
  writeManifest(manifestPath, next);
  return next;
}

export function commitStagedPrivateBuild(root, manifestPath, expectedCurrent, expectedPending) {
  const old = readManifest(manifestPath);
  if (!old?.pending || old.current.name !== expectedCurrent || old.pending.name !== expectedPending)
    throw Error('private_channel_handoff_changed');
  inspectPrivateBuild(root, old.current.name, old.current.hashes);
  inspectPrivateBuild(root, old.pending.name, old.pending.hashes);
  const next = { ...old, current: old.pending, rollback: old.current, pending: null,
    pendingAt: null, lastHandoffError: null, selectedAt: new Date().toISOString(),
    lastHandoff: { from: old.current.name, to: old.pending.name, at: new Date().toISOString() } };
  writeManifest(manifestPath, next);
  return next;
}

export function selectPrivateProfile(root, manifestPath, profilePath) {
  const old = readManifest(manifestPath);
  if (!old) throw Error('private_channel_no_selected_build');
  inspectPrivateBuild(root, old.current.name, old.current.hashes);
  const next = { ...old, profilePath: verifyProfilePath(profilePath) };
  writeManifest(manifestPath, next);
  return next;
}

export function rollbackPrivateBuild(root, manifestPath) {
  const old = readManifest(manifestPath);
  if (!old?.rollback) throw Error('private_channel_rollback_unavailable');
  inspectPrivateBuild(root, old.rollback.name, old.rollback.hashes);
  const next = { ...old, current: old.rollback, rollback: old.current, pending: null, pendingAt: null,
    lastHandoffError: null,
    selectedAt: new Date().toISOString() };
  writeManifest(manifestPath, next);
  return next;
}

export function inspectPrivateChannel(root, manifestPath) {
  const manifest = readManifest(manifestPath);
  if (!manifest) return null;
  return {
    current: inspectPrivateBuild(root, manifest.current.name, manifest.current.hashes),
    rollback: manifest.rollback
      ? inspectPrivateBuild(root, manifest.rollback.name, manifest.rollback.hashes) : null,
    pending: manifest.pending
      ? inspectPrivateBuild(root, manifest.pending.name, manifest.pending.hashes) : null,
    profilePath: manifest.profilePath ? verifyProfilePath(manifest.profilePath) : null,
    selectedAt: manifest.selectedAt,
    pendingAt: manifest.pendingAt ?? null,
    lastHandoff: manifest.lastHandoff ?? null,
    lastHandoffError: manifest.lastHandoffError ?? null,
  };
}

export function privateBuildLaunchArguments(profilePath) {
  if (!profilePath) throw Error('private_channel_profile_not_selected');
  return [`--user-data-dir=${verifyProfilePath(profilePath)}`];
}

export function archiveSupersededPrivateBuilds(root, manifestPath, runningExecutables = []) {
  const rootReal = realpathSync.native(root);
  const selected = inspectPrivateChannel(rootReal, manifestPath);
  if (!selected) throw Error('private_channel_no_selected_build');
  const protectedNames = new Set([selected.current.name, selected.rollback?.name, selected.pending?.name].filter(Boolean));
  const running = new Set(runningExecutables.map(value => path.resolve(value).toLowerCase()));
  const builds = readdirSync(rootReal, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && buildName.test(entry.name))
    .filter(entry => existsSync(path.join(rootReal, entry.name, 'win-unpacked', 'CasimirBot.exe')))
    .map(entry => entry.name).sort();
  const archiveRoot = path.join(rootReal, 'archived-development-packages');
  const required = Math.max(0, builds.length - protectedNames.size);
  const candidates = builds.filter(name => !protectedNames.has(name)).map(name => {
    const candidate = inspectPrivateBuild(rootReal, name);
    if (running.has(path.resolve(candidate.executable).toLowerCase())) return null;
    const source = realpathSync.native(path.join(rootReal, name));
    if (path.dirname(source) !== rootReal) throw Error('private_build_outside_desktop_root');
    const destination = path.join(archiveRoot, name);
    if (existsSync(destination)) throw Error('private_build_archive_already_exists');
    if (path.dirname(destination) !== archiveRoot) throw Error('private_build_archive_outside_root');
    return { name, source, destination };
  }).filter(Boolean);
  if (candidates.length < required) throw Error('private_build_retention_requires_review');
  const archived = [];
  if (required > 0) mkdirSync(archiveRoot, { recursive: true });
  for (const { name, source, destination } of candidates.slice(0, required)) {
    renameSync(source, destination);
    archived.push(name);
  }
  return archived;
}

function runningCasimirBotExecutables() {
  if (process.platform !== 'win32') return [];
  const output = execFileSync('powershell.exe', ['-NoProfile', '-Command',
    '$items = @(Get-Process CasimirBot -ErrorAction SilentlyContinue | ForEach-Object { [pscustomobject]@{ Id = $_.Id; Path = $_.Path } }); ConvertTo-Json -InputObject $items -Compress'],
  { encoding: 'utf8', windowsHide: true, timeout: 10_000, stdio: ['ignore', 'pipe', 'pipe'] });
  const parsed = output.trim() ? JSON.parse(output) : [];
  const processes = Array.isArray(parsed) ? parsed : [parsed];
  if (processes.some(value => !Number.isSafeInteger(value?.Id) || value.Id <= 0)) {
    throw Error('running_casimirbot_process_inventory_invalid');
  }
  const validPath = value => typeof value === 'string' && path.isAbsolute(value) &&
    path.basename(value).toLowerCase() === 'casimirbot.exe';
  if (processes.every(value => validPath(value.Path))) return processes.map(value => value.Path);

  // Some Windows policies hide Process.Path from PowerShell. The optional
  // developer-machine probe must report exactly the same PIDs or we fail closed.
  const fallbackOutput = execFileSync('python', ['-c',
    'import json,psutil; print(json.dumps([{"pid":p.pid,"exe":p.exe()} for p in psutil.process_iter(["name"]) if (p.info.get("name") or "").lower()=="casimirbot.exe"]))'],
  { encoding: 'utf8', windowsHide: true, timeout: 10_000, stdio: ['ignore', 'pipe', 'pipe'] });
  const fallback = JSON.parse(fallbackOutput);
  if (!Array.isArray(fallback) || fallback.some(value =>
    !Number.isSafeInteger(value?.pid) || value.pid <= 0 || !validPath(value.exe)) ||
      processes.map(value => value.Id).sort((a, b) => a - b).join(',') !==
      fallback.map(value => value.pid).sort((a, b) => a - b).join(',')) {
    throw Error('running_casimirbot_process_inventory_changed');
  }
  return fallback.map(value => value.exe);
}

function assertNoRunningCasimirBot() {
  if (process.platform !== 'win32') return;
  if (runningCasimirBotExecutables().length > 0) throw Error('close_running_casimirbot_before_private_launch');
}

async function waitForOldProcessExit(pid, timeoutMs = 45_000) {
  if (!Number.isSafeInteger(pid) || pid <= 0) throw Error('private_channel_invalid_old_pid');
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try { process.kill(pid, 0); }
    catch (error) {
      if (error?.code === 'ESRCH') return;
      if (error?.code !== 'EPERM') throw error;
    }
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  throw Error('private_channel_old_process_did_not_exit');
}

async function waitForAllCasimirBotProcessesExit(timeoutMs = 20_000) {
  if (process.platform !== 'win32') return;
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (runningCasimirBotExecutables().length === 0) return;
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  throw Error('close_running_casimirbot_before_private_launch');
}

export function parsePrivateHandoffArguments(argv) {
  const [command, currentName, pendingName, oldPidText] = argv.slice(2);
  const oldPid = Number(oldPidText);
  if (command !== 'handoff' || !buildName.test(currentName ?? '') ||
      !buildName.test(pendingName ?? '') || !Number.isSafeInteger(oldPid) || oldPid <= 0)
    throw Error('private_channel_invalid_handoff_request');
  return { currentName, pendingName, oldPid };
}

export function parsePrivateColdLaunchArguments(argv) {
  const [command, currentName, pendingName, extra] = argv.slice(2);
  if (command !== 'launch-pending' || !buildName.test(currentName ?? '') ||
      !buildName.test(pendingName ?? '') || currentName === pendingName ||
      extra !== undefined)
    throw Error('private_channel_invalid_cold_launch_request');
  return { currentName, pendingName };
}

function spawnPrivateExecutable(executable, profilePath) {
  return new Promise((resolve, reject) => {
    const child = spawn(executable, privateBuildLaunchArguments(profilePath),
      { detached: true, stdio: 'ignore', windowsHide: false });
    child.once('error', reject);
    child.once('spawn', () => { child.unref(); resolve(); });
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [command, name] = process.argv.slice(2);
  try {
    if (command === 'select' && name) {
      const next = selectPrivateBuild(desktopRoot, defaultManifest, name);
      console.log(`Private channel selected ${next.current.name} (EXE ${next.current.hashes.exe}). Rollback: ${next.rollback?.name ?? 'none'}.`);
    } else if (command === 'stage' && name) {
      const next = stagePrivateBuild(desktopRoot, defaultManifest, name);
      console.log(`Private channel staged ${next.pending.name} (EXE ${next.pending.hashes.exe}). Running build remains ${next.current.name}.`);
    } else if (command === 'unstage' && name) {
      const next = unstagePrivateBuild(desktopRoot, defaultManifest, name);
      console.log(`Private channel withdrew pending ${name}. Running build remains ${next.current.name}; rollback remains ${next.rollback?.name ?? 'none'}.`);
    } else if (command === 'profile' && name) {
      const next = selectPrivateProfile(desktopRoot, defaultManifest, name);
      console.log(`Private channel profile selected: ${next.profilePath}. Builds and grants were not changed.`);
    } else if (command === 'reconcile-stale' && name) {
      const [, expectedOldCurrent, currentName, rollbackName, expectedExeHash] = process.argv.slice(2);
      const next = reconcileStalePrivateBuild(desktopRoot, defaultManifest,
        expectedOldCurrent, currentName, rollbackName, expectedExeHash);
      console.log(`Private channel reconciled to ${next.current.name} (EXE ${next.current.hashes.exe}); rollback: ${next.rollback.name}.`);
    } else if (command === 'rollback') {
      const next = rollbackPrivateBuild(desktopRoot, defaultManifest);
      console.log(`Private channel rolled back to ${next.current.name} (EXE ${next.current.hashes.exe}).`);
    } else if (command === 'status') {
      const state = inspectPrivateChannel(desktopRoot, defaultManifest);
      console.log(state ? `Current: ${state.current.name} (EXE ${state.current.hashes.exe}); pending: ${state.pending?.name ?? 'none'}; rollback: ${state.rollback?.name ?? 'none'}; profile: ${state.profilePath ?? 'not selected'}.` : 'No private build selected.');
    } else if (command === 'status-json') {
      const state = inspectPrivateChannel(desktopRoot, defaultManifest);
      console.log(JSON.stringify(state ? { current: state.current.name, pending: state.pending?.name ?? null,
        rollback: state.rollback?.name ?? null, profileSelected: Boolean(state.profilePath),
        pendingAt: state.pendingAt, lastHandoff: state.lastHandoff,
        lastHandoffError: state.lastHandoffError } : null));
    } else if (command === 'handoff' && name) {
      const { pendingName, oldPid } = parsePrivateHandoffArguments(process.argv);
      const before = inspectPrivateChannel(desktopRoot, defaultManifest);
      if (!before || before.current.name !== name || before.pending?.name !== pendingName || !before.profilePath)
        throw Error('private_channel_handoff_changed');
      await waitForOldProcessExit(oldPid);
      await waitForAllCasimirBotProcessesExit();
      const next = commitStagedPrivateBuild(desktopRoot, defaultManifest, name, pendingName);
      const executable = inspectPrivateBuild(desktopRoot, next.current.name, next.current.hashes).executable;
      try {
        await spawnPrivateExecutable(executable, next.profilePath);
      } catch (error) {
        rollbackPrivateBuild(desktopRoot, defaultManifest);
        throw error;
      }
      console.log(`Launched ${next.current.name} from the retained profile. Full Harness must be owner-authorized again; pairing is checked separately.`);
    } else if (command === 'launch-pending' && name) {
      const { currentName, pendingName } = parsePrivateColdLaunchArguments(process.argv);
      const before = inspectPrivateChannel(desktopRoot, defaultManifest);
      if (!before || before.current.name !== currentName ||
          before.pending?.name !== pendingName || !before.profilePath)
        throw Error('private_channel_handoff_changed');
      assertNoRunningCasimirBot();
      const previousManifest = readManifest(defaultManifest);
      const next = commitStagedPrivateBuild(desktopRoot, defaultManifest,
        currentName, pendingName);
      const executable = inspectPrivateBuild(desktopRoot,
        next.current.name, next.current.hashes).executable;
      try {
        // A process can appear between the first check and the manifest write.
        // Never start a second private EXE against the retained profile.
        assertNoRunningCasimirBot();
        await spawnPrivateExecutable(executable, next.profilePath);
      } catch (error) {
        // The candidate never launched. Restore the exact prior selection,
        // pending package, and known-good rollback for a later retry.
        writeManifest(defaultManifest, previousManifest);
        throw error;
      }
      console.log(`Launched ${next.current.name} from the retained profile after a cold switch. Full Harness must be owner-authorized again; pairing is checked separately.`);
    } else if (command === 'launch') {
      const state = inspectPrivateChannel(desktopRoot, defaultManifest);
      if (!state) throw Error('private_channel_no_selected_build');
      assertNoRunningCasimirBot();
      await spawnPrivateExecutable(state.current.executable, state.profilePath);
      console.log(`Launched ${state.current.name} (EXE ${state.current.hashes.exe}).`);
    } else if (command === 'archive-superseded') {
      const archived = archiveSupersededPrivateBuilds(desktopRoot, defaultManifest, runningCasimirBotExecutables());
      console.log(`Archived superseded private builds: ${archived.join(', ') || 'none'}. Current and rollback were preserved.`);
    } else {
      throw Error('usage: private-dev-channel.mjs status|status-json|select <release-name>|stage <release-name>|unstage <exact-pending-name>|profile <existing-profile-path>|reconcile-stale <expected-old> <current> <rollback> <expected-exe-hash>|rollback|launch|launch-pending <current-name> <pending-name>|handoff <current-name> <pending-name> <old-pid>|archive-superseded');
    }
  } catch (error) {
    if (command === 'handoff') {
      try { recordPrivateHandoffFailure(defaultManifest, error); }
      catch { /* retain the original handoff failure */ }
    }
    console.error(error instanceof Error ? error.message : 'private_channel_failed');
    process.exitCode = 1;
  }
}
