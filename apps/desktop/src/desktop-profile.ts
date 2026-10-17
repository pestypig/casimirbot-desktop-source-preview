import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import path from "node:path";

export const PRIVATE_PROFILE_PIN_SCHEMA = "casimirbot.private_profile_pin.v1";
export const PRIVATE_PROFILE_PIN_FILE = "local-mvp-profile.json";

/** Profile selection is independent of build/version. Never reads or copies a vault. */
export function resolveDesktopProfile(input: {
  privateLocalMvp: boolean;
  defaultUserDataPath: string;
  localAppDataPath?: string;
  overridePath: string | null;
}): { userDataPath: string; windowTitle: string } {
  let pinned: string | null = null;
  if (input.privateLocalMvp && input.localAppDataPath) {
    const root = path.join(input.localAppDataPath, "CasimirBot-private-validation");
    const pinFile = path.join(root, PRIVATE_PROFILE_PIN_FILE);
    if (existsSync(pinFile)) {
      const pin = JSON.parse(readFileSync(pinFile, "utf8").replace(/^\uFEFF/, ""));
      if (pin?.schema !== PRIVATE_PROFILE_PIN_SCHEMA || typeof pin.profileDirectory !== "string" ||
          !/^[A-Za-z0-9][A-Za-z0-9_-]{0,95}$/.test(pin.profileDirectory)) {
        throw new Error("Private preview profile record is invalid; do not create a replacement profile.");
      }
      const candidate = path.join(root, pin.profileDirectory);
      if (!existsSync(candidate) || !statSync(candidate).isDirectory()) {
        throw new Error("Saved private preview profile is missing; restore it before launching.");
      }
      pinned = realpathSync(candidate);
      if (path.dirname(pinned) !== realpathSync(root)) {
        throw new Error("Private preview profile must stay inside its profile directory.");
      }
    }
  }
  if (input.privateLocalMvp && !input.overridePath && !pinned) {
    throw new Error("No private preview profile selected. Use the reviewed local MVP launcher to retain your existing connections; an empty profile was not created.");
  }
  const selected = input.overridePath ?? pinned ?? input.defaultUserDataPath;
  if ((input.overridePath || pinned) && (!existsSync(selected) || !statSync(selected).isDirectory())) {
    throw new Error("Desktop profile directory does not exist; refusing to create a replacement.");
  }
  const retained = pinned !== null && realpathSync(selected) === pinned;
  const label = path.basename(selected).replace(/[\r\n\u0000-\u001f]/g, " ").slice(0, 96);
  return {
    userDataPath: selected,
    windowTitle: retained ? `CasimirBot — Private preview · ${label}`
      : input.overridePath ? `CasimirBot — Isolated test · ${label}`
      : "CasimirBot",
  };
}
