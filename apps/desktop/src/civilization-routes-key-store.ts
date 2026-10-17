import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { ProviderCredentialKeyStoragePort } from "./provider-credential-key";

type Stored = { version: 1; key: string | null };
export type CivilizationRoutesKeyState = {
  configured: boolean;
  source: "saved" | "launcher" | "none";
};

export const validCivilizationRoutesKey = (value: unknown): value is string =>
  typeof value === "string" && /^AIza[0-9A-Za-z_-]{20,}$/u.test(value);

/** The key never crosses a secret-returning renderer bridge or enters browser storage. */
export class CivilizationRoutesKeyStore {
  private readonly file: string;

  constructor(private readonly input: {
    userDataPath: string;
    storage: ProviderCredentialKeyStoragePort;
    launcherKey?: string;
  }) {
    this.file = path.join(input.userDataPath, "provider-connections", "civilization-routes.dpapi");
  }

  private read(): Stored | null {
    if (!existsSync(this.file)) return null;
    if (!this.input.storage.isEncryptionAvailable()) throw new Error("storage_unavailable");
    const bytes = readFileSync(this.file);
    if (bytes.byteLength > 4096) throw new Error("storage_unavailable");
    const record = JSON.parse(this.input.storage.decryptString(bytes)) as Stored;
    if (record.version !== 1 || (record.key !== null && !validCivilizationRoutesKey(record.key))) {
      throw new Error("storage_unavailable");
    }
    return record;
  }

  keyForService(): string | null {
    const record = this.read();
    return record ? record.key : this.input.launcherKey?.trim() || null;
  }

  inspect(): CivilizationRoutesKeyState {
    const record = this.read();
    if (record) return { configured: Boolean(record.key), source: record.key ? "saved" : "none" };
    return this.input.launcherKey?.trim()
      ? { configured: true, source: "launcher" }
      : { configured: false, source: "none" };
  }

  save(value: unknown): CivilizationRoutesKeyState {
    const key = typeof value === "string" ? value.trim() : value;
    if (!validCivilizationRoutesKey(key)) throw new Error("invalid_key_format");
    return this.write(key);
  }

  clear(): CivilizationRoutesKeyState {
    // A tombstone prevents silently falling back to a launcher key.
    return this.write(null);
  }

  private write(key: string | null): CivilizationRoutesKeyState {
    if (!this.input.storage.isEncryptionAvailable()) throw new Error("storage_unavailable");
    let temporary: string | null = null;
    try {
      const encrypted = this.input.storage.encryptString(JSON.stringify({ version: 1, key } satisfies Stored));
      mkdirSync(path.dirname(this.file), { recursive: true });
      temporary = `${this.file}.${randomBytes(8).toString("hex")}.tmp`;
      writeFileSync(temporary, encrypted, { flag: "wx", mode: 0o600 });
      renameSync(temporary, this.file);
      temporary = null;
      return this.inspect();
    } catch {
      throw new Error("storage_unavailable");
    } finally {
      if (temporary) {
        try { rmSync(temporary, { force: true }); } catch { /* Never return filesystem detail. */ }
      }
    }
  }
}
