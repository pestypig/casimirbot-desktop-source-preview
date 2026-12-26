import { randomBytes } from "node:crypto";
import {
  existsSync, lstatSync, mkdirSync, readFileSync, readdirSync,
  renameSync, writeFileSync,
} from "node:fs";
import path from "node:path";
import {
  DESKTOP_MINECRAFT_INTEGRATED_WORLD_SCHEMA,
  type DesktopMinecraftIntegratedWorldState,
} from "../../../shared/desktop-minecraft-integrated-world";
import { DESKTOP_LOCAL_MINECRAFT_INTEGRATED_WORLDS_RELATIVE_PATH } from
  "./service-environment";

const STORE_SCHEMA = "casimirbot.local_minecraft_integrated_world_profiles/1" as const;
type Entry = { owner_profile_id: string; game_directory: string; world_folder: string };

const storePath = (userDataPath: string) => path.join(
  path.resolve(userDataPath), DESKTOP_LOCAL_MINECRAFT_INTEGRATED_WORLDS_RELATIVE_PATH,
);
const readEntries = (userDataPath: string): Entry[] => {
  const file = storePath(userDataPath);
  if (!existsSync(file) || lstatSync(file).size > 64 * 1024) return [];
  try {
    const data = JSON.parse(readFileSync(file, "utf8")) as { schema?: unknown; profiles?: unknown };
    if (data.schema !== STORE_SCHEMA || !Array.isArray(data.profiles)) return [];
    return data.profiles.filter((entry): entry is Entry =>
      Boolean(entry) && typeof entry === "object" && !Array.isArray(entry) &&
      Object.keys(entry).length === 3 &&
      typeof entry.owner_profile_id === "string" &&
      typeof entry.game_directory === "string" &&
      typeof entry.world_folder === "string");
  } catch { return []; }
};
const state = (entry?: Entry): DesktopMinecraftIntegratedWorldState => Object.freeze({
  schema: DESKTOP_MINECRAFT_INTEGRATED_WORLD_SCHEMA,
  configured: Boolean(entry),
  worldFolder: entry?.world_folder ?? null,
  gameDirectory: entry?.game_directory ?? null,
});
const writeEntries = (userDataPath: string, entries: Entry[]) => {
  const file = storePath(userDataPath);
  mkdirSync(path.dirname(file), { recursive: true });
  const temporary = `${file}.${process.pid}.${randomBytes(6).toString("hex")}.tmp`;
  writeFileSync(temporary, `${JSON.stringify({ schema: STORE_SCHEMA, profiles: entries }, null, 2)}\n`, {
    encoding: "utf8", mode: 0o600, flag: "wx",
  });
  renameSync(temporary, file);
};

export const inspectDesktopMinecraftIntegratedWorld = (input: {
  userDataPath: string; ownerProfileId: string;
}): DesktopMinecraftIntegratedWorldState => state(readEntries(input.userDataPath).find(
  entry => entry.owner_profile_id === input.ownerProfileId,
));

export const isCurrentDesktopMinecraftWorld = (userDataPath: string, ownerProfileId: string, worldDirectory: string) => {
  const selected = inspectDesktopMinecraftIntegratedWorld({ userDataPath, ownerProfileId });
  return Boolean(selected.gameDirectory && selected.worldFolder &&
    path.win32.relative(path.win32.join(selected.gameDirectory, "saves", selected.worldFolder), worldDirectory) === "");
};

// Companion pairing uses the matched live mod handshake. The general
// integrated sensor keeps its own installation check and saved selection.
export const inspectSpikeSaveDirectory = (worldDirectory: string) => {
  const selected = path.win32.resolve(worldDirectory);
  const worldFolder = path.win32.basename(selected);
  const savesDirectory = path.win32.dirname(selected);
  const gameDirectory = path.win32.dirname(savesDirectory);
  if (!/^[A-Za-z]:[\\/]/u.test(worldDirectory) ||
      worldDirectory.startsWith("\\\\") ||
      path.win32.basename(savesDirectory).toLowerCase() !== "saves" ||
      !worldFolder || worldFolder === "." || worldFolder === ".." ||
      ![gameDirectory, savesDirectory, selected,
        path.win32.join(gameDirectory, "config"),
        path.win32.join(gameDirectory, "mods")].every(dir =>
        existsSync(dir) && lstatSync(dir).isDirectory() && !lstatSync(dir).isSymbolicLink()) ||
      !existsSync(path.win32.join(selected, "level.dat")) ||
      !lstatSync(path.win32.join(selected, "level.dat")).isFile()) {
    throw new Error("minecraft_integrated_world_invalid");
  }
  return { gameDirectory, worldFolder };
};

export const inspectSelectedMinecraftWorldDirectory = (worldDirectory: string) => {
  const selected=inspectSpikeSaveDirectory(worldDirectory);
  if(!readdirSync(path.win32.join(selected.gameDirectory, "mods")).some(name =>
      /^HelixFabricSensor-[\w.+-]+\.jar$/iu.test(name)))
    throw new Error("minecraft_integrated_world_invalid: missing_world_sensor");
  return selected;
};

/** Only a native folder-picker result may enter this owner-profile selection. */
export const saveDesktopMinecraftIntegratedWorld = (input: {
  userDataPath: string; ownerProfileId: string; worldDirectory: string;
}): DesktopMinecraftIntegratedWorldState => {
  const { gameDirectory, worldFolder } = inspectSelectedMinecraftWorldDirectory(input.worldDirectory);
  const entry: Entry = {
    owner_profile_id: input.ownerProfileId,
    game_directory: gameDirectory,
    world_folder: worldFolder,
  };
  writeEntries(input.userDataPath, [
    ...readEntries(input.userDataPath).filter(item => item.owner_profile_id !== input.ownerProfileId),
    entry,
  ]);
  return state(entry);
};

export const clearDesktopMinecraftIntegratedWorld = (input: {
  userDataPath: string; ownerProfileId: string;
}): DesktopMinecraftIntegratedWorldState => {
  writeEntries(input.userDataPath, readEntries(input.userDataPath).filter(
    entry => entry.owner_profile_id !== input.ownerProfileId,
  ));
  return state();
};
