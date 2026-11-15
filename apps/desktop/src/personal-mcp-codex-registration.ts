import { execFile } from "node:child_process";
import { realpathSync } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const SERVER_NAME = "casimirbot_personal";
const STDIO_SWITCH = "--mcp-stdio-personal";
const CONFIG_SCHEMA = "1";
const deny = (reason: string): never => {
  throw new Error(`personal_mcp_codex_${reason}`);
};

type CliResult = Readonly<{ stdout: string; stderr: string }>;
type CliRunner = (args: readonly string[]) => Promise<CliResult>;
type CodexEntry = Readonly<{
  name?: unknown;
  enabled?: unknown;
  transport?: {
    type?: unknown;
    command?: unknown;
    args?: unknown;
    env?: unknown;
  };
}>;
type RegistrationInput = Readonly<{
  codexBinary: string;
  casimirExe: string;
  stdioScript: string;
  slotId: string;
  profileId: string;
  installationId: string;
  deviceId: string;
  discoveryPath: string;
  run?: CliRunner;
}>;
type InspectionInput = Readonly<{
  codexBinary: string;
  casimirExe: string;
  profileId: string;
  installationId: string;
  deviceId: string;
  discoveryPathForSlot: (slotId: string) => string;
  run?: CliRunner;
}>;
type RegistrationResult = Readonly<{
  serverName: string;
  changed: boolean;
  confirm: () => Promise<void>;
  rollback: () => Promise<void>;
}>;
type RestorableEntry = Readonly<{
  serverName: string;
  command: string;
  script: string;
  environment: Record<string, string>;
  enabled: boolean;
}>;

const validId = (value: string, max = 160): boolean =>
  typeof value === "string" && value.length > 0 && value.length <= max &&
  !/[\x00-\x1f\x7f]/u.test(value);
const samePath = (a: string, b: string): boolean =>
  path.resolve(a).toLowerCase() === path.resolve(b).toLowerCase();
const sameExistingFile = (a: string, b: string): boolean => {
  try { return samePath(realpathSync.native(a), realpathSync.native(b)); }
  catch { return false; }
};

function expectedEnvironment(input: Readonly<{
  slotId: string;
  profileId: string;
  installationId: string;
  deviceId: string;
  discoveryPath: string;
}>): Record<string, string> {
  return {
    ELECTRON_RUN_AS_NODE: "1",
    CASIMIR_PERSONAL_MCP_CONFIG_SCHEMA: CONFIG_SCHEMA,
    CASIMIR_PERSONAL_MCP_SLOT_ID: input.slotId,
    CASIMIR_PERSONAL_MCP_PROFILE_ID: input.profileId,
    CASIMIR_PERSONAL_MCP_INSTALLATION_ID: input.installationId,
    CASIMIR_PERSONAL_MCP_DEVICE_ID: input.deviceId,
    CASIMIR_PERSONAL_MCP_PRIVATE_DISCOVERY_PATH: input.discoveryPath,
  };
}

function isOwnedEntry(value: CodexEntry): boolean {
  const transport = value.transport;
  const env = transport?.env;
  const args = transport?.args;
  return Boolean(typeof value.name === "string" &&
    /^[A-Za-z0-9_][A-Za-z0-9_-]{0,63}$/u.test(value.name) && transport?.type === "stdio" &&
    typeof transport.command === "string" &&
    path.basename(transport.command).toLowerCase() === "casimirbot.exe" &&
    Array.isArray(args) && args.length === 2 &&
    typeof args[0] === "string" &&
    args[0].toLowerCase().endsWith(
      path.join("resources", "app.asar", "dist", "personal-mcp-stdio.cjs")
        .toLowerCase()) && args[1] === STDIO_SWITCH &&
    env && typeof env === "object" && !Array.isArray(env) &&
    (env as Record<string, unknown>).CASIMIR_PERSONAL_MCP_CONFIG_SCHEMA ===
      CONFIG_SCHEMA);
}

function entryNameForInstallation(entries: CodexEntry[],
  input: Pick<RegistrationInput, "profileId" | "installationId" | "deviceId">): string {
  const matching = entries.filter(entry => {
    const env = entry.transport?.env as Record<string, unknown> | undefined;
    return env && env.CASIMIR_PERSONAL_MCP_PROFILE_ID === input.profileId &&
      env.CASIMIR_PERSONAL_MCP_INSTALLATION_ID === input.installationId &&
      env.CASIMIR_PERSONAL_MCP_DEVICE_ID === input.deviceId;
  });
  // A renamed entry still belongs to the same installation. Never choose
  // between duplicate bindings or substitute another profile's named entry.
  if (matching.length > 1 || matching.some(entry => !isOwnedEntry(entry)))
    return deny("entry_conflict");
  return matching.length ? matching[0].name as string : SERVER_NAME;
}

function matchesExpected(value: CodexEntry,
  command: string, script: string, env: Record<string, string>,
  requireEnabled = true): boolean {
  if (!isOwnedEntry(value) || (requireEnabled && value.enabled !== true) ||
      !samePath(value.transport!.command as string, command) ||
      !samePath((value.transport!.args as string[])[0], script)) return false;
  const saved = value.transport!.env as Record<string, unknown>;
  return Object.keys(saved).length === Object.keys(env).length &&
    Object.entries(env).every(([key, expected]) => saved[key] === expected);
}

async function readEntries(run: CliRunner): Promise<CodexEntry[]> {
  let parsed: unknown;
  try { parsed = JSON.parse((await run(["mcp", "list", "--json"])).stdout); }
  catch { return deny("inspect_failed"); }
  if (!Array.isArray(parsed) || parsed.length > 512 ||
      !parsed.every(value => value && typeof value === "object"))
    return deny("inspect_failed");
  return parsed as CodexEntry[];
}

function validateInput(input: RegistrationInput): Record<string, string> {
  const expectedScript = path.join(path.dirname(input.casimirExe),
    "resources", "app.asar", "dist", "personal-mcp-stdio.cjs");
  if (![input.codexBinary, input.casimirExe, input.stdioScript,
      input.discoveryPath].every(value => typeof value === "string" &&
        path.isAbsolute(value) && validId(value, 1024)) ||
      path.basename(input.codexBinary).toLowerCase() !== "codex.exe" ||
      path.basename(input.casimirExe).toLowerCase() !== "casimirbot.exe" ||
      !samePath(input.stdioScript, expectedScript) ||
      path.basename(input.discoveryPath) !==
        `personal-mcp-${input.slotId}.json` ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu
        .test(input.slotId) ||
      !validId(input.profileId) ||
      !/^desktop_install_[a-f0-9]{32}$/u.test(input.installationId) ||
      !/^desktop_device_[A-Za-z0-9_-]{22}$/u.test(input.deviceId))
    return deny("configuration_invalid");
  return expectedEnvironment(input);
}

function restorableEntry(value: CodexEntry, input: RegistrationInput): RestorableEntry {
  if (!isOwnedEntry(value) || typeof value.enabled !== "boolean")
    return deny("entry_conflict");
  const transport = value.transport!;
  const saved = transport.env as Record<string, unknown>;
  const keys = ["CASIMIR_PERSONAL_MCP_SLOT_ID", "CASIMIR_PERSONAL_MCP_PROFILE_ID",
    "CASIMIR_PERSONAL_MCP_INSTALLATION_ID", "CASIMIR_PERSONAL_MCP_DEVICE_ID",
    "CASIMIR_PERSONAL_MCP_PRIVATE_DISCOVERY_PATH"] as const;
  if (!keys.every(key => typeof saved[key] === "string"))
    return deny("entry_conflict");
  const prior = {
    ...input,
    casimirExe: transport.command as string,
    stdioScript: (transport.args as string[])[0],
    slotId: saved.CASIMIR_PERSONAL_MCP_SLOT_ID as string,
    profileId: saved.CASIMIR_PERSONAL_MCP_PROFILE_ID as string,
    installationId: saved.CASIMIR_PERSONAL_MCP_INSTALLATION_ID as string,
    deviceId: saved.CASIMIR_PERSONAL_MCP_DEVICE_ID as string,
    discoveryPath: saved.CASIMIR_PERSONAL_MCP_PRIVATE_DISCOVERY_PATH as string,
  };
  let environment: Record<string, string>;
  try { environment = validateInput(prior); }
  catch { return deny("entry_conflict"); }
  if (!matchesExpected(value, prior.casimirExe, prior.stdioScript,
    environment, false)) return deny("entry_conflict");
  return { serverName: value.name as string,
    command: prior.casimirExe, script: prior.stdioScript,
    environment, enabled: value.enabled };
}

const addEntry = (run: CliRunner, entry: RestorableEntry): Promise<CliResult> =>
  run(["mcp", "add", entry.serverName,
    ...Object.entries(entry.environment).flatMap(([key, value]) =>
      ["--env", `${key}=${value}`]),
    "--", entry.command, entry.script, STDIO_SWITCH]);

async function rollbackExactEntry(run: CliRunner, next: RestorableEntry,
  previous: RestorableEntry | null): Promise<void> {
  const current = (await readEntries(run)).filter(entry => entry.name === next.serverName);
  if (current.length !== 1 || !matchesExpected(current[0], next.command,
    next.script, next.environment)) return deny("entry_conflict");
  if (!previous || !previous.enabled) {
    await run(["mcp", "remove", next.serverName]);
    if ((await readEntries(run)).some(entry => entry.name === next.serverName))
      return deny("remove_failed");
    if (previous) return deny("rollback_unavailable");
    return;
  }
  await addEntry(run, previous);
  const restored = (await readEntries(run)).filter(entry => entry.name === next.serverName);
  if (restored.length !== 1 || !matchesExpected(restored[0],
    previous.command, previous.script, previous.environment))
    return deny("restore_failed");
}

async function cleanupFailedWrite(run: CliRunner, next: RestorableEntry,
  previous: RestorableEntry | null): Promise<void> {
  let current: CodexEntry[];
  try { current = (await readEntries(run)).filter(entry => entry.name === next.serverName); }
  catch { return deny("cleanup_unconfirmed"); }
  if (current.length === 0 && !previous) return;
  if (current.length === 1 && previous &&
      current[0].enabled === previous.enabled &&
      matchesExpected(current[0], previous.command, previous.script,
        previous.environment, false)) return;
  if (current.length !== 1 || !matchesExpected(current[0], next.command,
    next.script, next.environment)) return deny("cleanup_unconfirmed");
  await rollbackExactEntry(run, next, previous);
}

function runner(input: Pick<RegistrationInput, "codexBinary" | "run">): CliRunner {
  return input.run ?? (async args => {
    try {
      const result = await execFileAsync(input.codexBinary, [...args], {
        windowsHide: true, timeout: 15_000, maxBuffer: 1_048_576,
      });
      return { stdout: result.stdout, stderr: result.stderr };
    } catch { return deny("cli_unavailable"); }
  });
}

export async function registerPersonalMcpWithCodex(
  input: RegistrationInput,
): Promise<RegistrationResult> {
  const environment = validateInput(input);
  const run = runner(input);
  const entries = await readEntries(run);
  const serverName = entryNameForInstallation(entries, input);
  const confirm = async (): Promise<void> => {
    const current = (await readEntries(run)).filter(entry => entry.name === serverName);
    if (current.length !== 1 || !matchesExpected(current[0], input.casimirExe,
      input.stdioScript, environment)) return deny("entry_changed");
  };
  const existing = entries.filter(entry => entry.name === serverName);
  if (existing.length > 1) return deny("entry_conflict");
  const before = existing[0];
  if (before && !isOwnedEntry(before)) return deny("entry_conflict");
  // Falling back to the default name must not replace another profile or
  // installation when this installation's own entry has disappeared.
  const savedIdentity = before?.transport?.env as Record<string, unknown> | undefined;
  if (before && (!savedIdentity ||
      savedIdentity.CASIMIR_PERSONAL_MCP_PROFILE_ID !== input.profileId ||
      savedIdentity.CASIMIR_PERSONAL_MCP_INSTALLATION_ID !== input.installationId ||
      savedIdentity.CASIMIR_PERSONAL_MCP_DEVICE_ID !== input.deviceId))
    return deny("entry_conflict");
  const previous = before ? restorableEntry(before, input) : null;
  if (before && matchesExpected(before, input.casimirExe,
    input.stdioScript, environment))
    return { serverName, changed: false, confirm,
      rollback: async () => {} };
  const next = { serverName, command: input.casimirExe, script: input.stdioScript,
    environment, enabled: true };
  try {
    await addEntry(run, next);
    const updated = (await readEntries(run)).filter(entry => entry.name === serverName);
    if (updated.length !== 1 || !matchesExpected(updated[0], input.casimirExe,
      input.stdioScript, environment)) return deny("verify_failed");
  } catch (error) {
    await cleanupFailedWrite(run, next, previous);
    throw error;
  }
  return { serverName, changed: true, confirm,
    rollback: () => rollbackExactEntry(run, next, previous) };
}

export async function inspectPersonalMcpCodexRegistration(
  input: InspectionInput,
): Promise<Readonly<{ slotId: string; discoveryPath: string }> | null> {
  const run = runner(input);
  const entries = await readEntries(run);
  const serverName = entryNameForInstallation(entries, input);
  const existing = entries.filter(entry => entry.name === serverName);
  if (!existing.length) return null;
  if (existing.length !== 1 || !isOwnedEntry(existing[0])) return deny("entry_conflict");
  const saved = existing[0].transport!.env as Record<string, unknown>;
  const slotId = saved.CASIMIR_PERSONAL_MCP_SLOT_ID;
  if (typeof slotId !== "string") return deny("entry_conflict");
  const registration: RegistrationInput = {
    codexBinary: input.codexBinary,
    casimirExe: input.casimirExe,
    stdioScript: path.join(path.dirname(input.casimirExe), "resources",
      "app.asar", "dist", "personal-mcp-stdio.cjs"),
    slotId,
    profileId: input.profileId,
    installationId: input.installationId,
    deviceId: input.deviceId,
    discoveryPath: input.discoveryPathForSlot(slotId),
    run,
  };
  let environment: Record<string, string>;
  try { environment = validateInput(registration); }
  catch { return deny("entry_conflict"); }
  if (!matchesExpected(existing[0], registration.casimirExe,
    registration.stdioScript, environment, false)) {
    if (saved.CASIMIR_PERSONAL_MCP_PROFILE_ID !== input.profileId ||
        saved.CASIMIR_PERSONAL_MCP_INSTALLATION_ID !== input.installationId ||
        saved.CASIMIR_PERSONAL_MCP_DEVICE_ID !== input.deviceId) return null;
    // An installed update or private test package changes the executable path.
    // Accept only an otherwise exact, owned registration for this installation;
    // registerPersonalMcpWithCodex will replace and verify the old path.
    const prior = restorableEntry(existing[0], registration);
    if (Object.keys(prior.environment).length !== Object.keys(environment).length ||
        !Object.entries(environment).every(([key, value]) =>
          key === "CASIMIR_PERSONAL_MCP_PRIVATE_DISCOVERY_PATH"
            ? sameExistingFile(prior.environment[key], value)
            : prior.environment[key] === value)) return deny("entry_conflict");
  }
  return { slotId, discoveryPath: registration.discoveryPath };
}

export async function removeExactPersonalMcpFromCodex(
  input: RegistrationInput,
): Promise<boolean> {
  const environment = validateInput(input);
  const run = runner(input);
  const entries = await readEntries(run);
  const serverName = entryNameForInstallation(entries, input);
  const existing = entries.filter(entry => entry.name === serverName);
  if (existing.length > 1) return deny("entry_conflict");
  if (!existing.length) return false;
  if (!matchesExpected(existing[0], input.casimirExe,
    input.stdioScript, environment, false)) return deny("entry_conflict");
  await run(["mcp", "remove", serverName]);
  if ((await readEntries(run)).some(entry => entry.name === serverName))
    return deny("remove_failed");
  return true;
}
