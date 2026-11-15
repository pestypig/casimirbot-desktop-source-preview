import { existsSync, lstatSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

/** The domain cookie stays in native encrypted storage, never the renderer. */
export function createFriendsPartiesSessionStorage(input: {
  userDataPath: string;
  storage: { isEncryptionAvailable(): boolean; encryptString(value: string): Buffer; decryptString(value: Buffer): string };
}) {
  const file = path.join(input.userDataPath, "security", "friends-parties-session.bin");
  const regular = () => !existsSync(file) || (lstatSync(file).isFile() && !lstatSync(file).isSymbolicLink());
  return {
    load(): string | null {
      try {
        if (!input.storage.isEncryptionAvailable() || !existsSync(file) || !regular()) return null;
        const bytes = readFileSync(file);
        return bytes.length <= 65_536 ? input.storage.decryptString(bytes) : null;
      } catch { return null; }
    },
    save(value: string | null): void {
      if (!regular()) throw new Error("coordination_storage_unavailable");
      if (value === null) { rmSync(file, { force: true }); return; }
      if (!input.storage.isEncryptionAvailable()) return;
      mkdirSync(path.dirname(file), { recursive: true });
      const temporary = `${file}.${crypto.randomUUID()}.tmp`;
      try {
        writeFileSync(temporary, input.storage.encryptString(value), { flag: "wx", mode: 0o600, flush: true });
        renameSync(temporary, file);
      } finally { rmSync(temporary, { force: true }); }
    },
  };
}
