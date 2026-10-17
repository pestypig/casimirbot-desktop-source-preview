import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import type { Rectangle } from "electron";
import { z } from "zod";
import type { CurrentMinecraftPlayerStatus } from "./environment-mission-player-status";
import type { VerifiedMinecraftWindow } from "./environment-mission-hud";

const execFileAsync = promisify(execFile);
const MAX_OBSERVATION_AGE_MS = 1_500;
const MAX_PROCESS_START_DELTA_MS = 1_000;
const rectSchema = z.object({
  x: z.number().int().safe(), y: z.number().int().safe(),
  width: z.number().int().min(1).max(32_768),
  height: z.number().int().min(1).max(32_768),
}).strict();
const foregroundSchema = z.object({
  schema: z.literal("helix.minecraft.hud_foreground_window.v1"),
  status: z.literal("observed"),
  client_process_id: z.number().int().positive(),
  client_process_started_at: z.string().datetime({ offset: true }),
  bounds_physical: rectSchema,
  observed_at: z.string().datetime({ offset: true }),
  credential_included: z.literal(false),
  input_sent: z.literal(false),
}).strict();

export type HudForegroundProbe = (scriptPath: string) => Promise<string>;
export type PhysicalToDip = (bounds: Rectangle) => Rectangle;

/** The native script and the Fabric status are independent observations of
 * one client process. Neither observation grants player action authority. */
export function verifyMinecraftForegroundEvidence(input: {
  raw: string;
  player: CurrentMinecraftPlayerStatus;
  physicalToDip: PhysicalToDip;
  nowMs?: number;
}): VerifiedMinecraftWindow | null {
  if (Buffer.byteLength(input.raw, "utf8") > 4_096) return null;
  try {
    const parsed = foregroundSchema.safeParse(JSON.parse(input.raw));
    if (!parsed.success) return null;
    const observation = parsed.data;
    const nowMs = input.nowMs ?? Date.now();
    const age = nowMs - Date.parse(observation.observed_at);
    const startDelta = Math.abs(Date.parse(observation.client_process_started_at) -
      Date.parse(input.player.clientProcessStartedAt));
    if (!Number.isFinite(nowMs) || age < -1_000 || age > MAX_OBSERVATION_AGE_MS ||
        observation.client_process_id !== input.player.clientProcessId ||
        !Number.isFinite(startDelta) || startDelta > MAX_PROCESS_START_DELTA_MS) return null;
    const bounds = input.physicalToDip(observation.bounds_physical);
    if (!rectSchema.safeParse(bounds).success) return null;
    return { clientProcessId: observation.client_process_id, foreground: true, bounds };
  } catch { return null; }
}

/** Fixed packaged script only; no renderer-provided executable, path or args. */
export async function probeMinecraftForeground(input: {
  runtimeRoot: string;
  player: CurrentMinecraftPlayerStatus;
  physicalToDip: PhysicalToDip;
  nowMs?: number;
  expectedScriptSha256?: string;
  runProbe?: HudForegroundProbe;
}): Promise<VerifiedMinecraftWindow | null> {
  if (process.platform !== "win32") return null;
  const scriptPath = path.join(input.runtimeRoot, "scripts",
    "helix-minecraft-hud-foreground.ps1");
  try {
    if (input.expectedScriptSha256 &&
        !matchesPackagedProbeDigest(scriptPath, input.expectedScriptSha256)) return null;
    const raw = await (input.runProbe ?? runPackagedProbe)(scriptPath);
    return verifyMinecraftForegroundEvidence({ raw, player: input.player,
      physicalToDip: input.physicalToDip, nowMs: input.nowMs });
  } catch { return null; }
}

function matchesPackagedProbeDigest(scriptPath: string, expected: string): boolean {
  if (!/^[a-f0-9]{64}$/u.test(expected)) return false;
  const stat = lstatSync(scriptPath);
  if (!stat.isFile() || stat.isSymbolicLink() || stat.size < 1 || stat.size > 16_384 ||
      realpathSync(scriptPath) !== scriptPath) return false;
  return createHash("sha256").update(readFileSync(scriptPath)).digest("hex") === expected;
}

async function runPackagedProbe(scriptPath: string): Promise<string> {
  const { stdout } = await execFileAsync("powershell.exe", ["-NoProfile",
    "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", scriptPath], {
    windowsHide: true, timeout: 1_500, maxBuffer: 4_096,
  });
  return stdout;
}
