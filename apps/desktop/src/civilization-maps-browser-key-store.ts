import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { ProviderCredentialKeyStoragePort } from "./provider-credential-key";

type Stored = { version: 1; key: string | null };

export const validCivilizationMapsBrowserKey = (value: unknown): value is string =>
  typeof value === "string" && /^AIza[0-9A-Za-z_-]{20,}$/u.test(value);

/** A browser-restricted key is returned only to the trusted map renderer, never to the app server. */
export class CivilizationMapsBrowserKeyStore {
  private readonly file: string;

  constructor(private readonly input: {
    userDataPath: string;
    storage: ProviderCredentialKeyStoragePort;
  }) {
    this.file = path.join(input.userDataPath, "provider-connections", "civilization-maps-browser.dpapi");
  }

  read(): { key: string | null; hasRecord: boolean } {
    if (!existsSync(this.file)) return { key: null, hasRecord: false };
    if (!this.input.storage.isEncryptionAvailable()) throw new Error("storage_unavailable");
    const bytes = readFileSync(this.file);
    if (bytes.byteLength > 4096) throw new Error("storage_unavailable");
    const record = JSON.parse(this.input.storage.decryptString(bytes)) as Stored;
    if (record.version !== 1 || (record.key !== null && !validCivilizationMapsBrowserKey(record.key))) {
      throw new Error("storage_unavailable");
    }
    return { key: record.key, hasRecord: true };
  }

  save(value: unknown): void {
    const key = typeof value === "string" ? value.trim() : value;
    if (!validCivilizationMapsBrowserKey(key)) throw new Error("invalid_key_format");
    this.write(key);
  }

  clear(): void { this.write(null); }

  private write(key: string | null): void {
    if (!this.input.storage.isEncryptionAvailable()) throw new Error("storage_unavailable");
    let temporary: string | null = null;
    try {
      const encrypted = this.input.storage.encryptString(JSON.stringify({ version: 1, key } satisfies Stored));
      mkdirSync(path.dirname(this.file), { recursive: true });
      temporary = `${this.file}.${randomBytes(8).toString("hex")}.tmp`;
      writeFileSync(temporary, encrypted, { flag: "wx", mode: 0o600 });
      renameSync(temporary, this.file);
      temporary = null;
    } catch {
      throw new Error("storage_unavailable");
    } finally {
      if (temporary) {
        try { rmSync(temporary, { force: true }); } catch { /* Never return filesystem detail. */ }
      }
    }
  }
}
