import { createHash, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { ProviderCredentialKeyStoragePort } from "./provider-credential-key";

type Stored = { version: 2; profileId: string; key: string | null };
type LegacyStored = { version: 1; key: string | null };

export const validCivilizationMapsBrowserKey = (value: unknown): value is string =>
  typeof value === "string" && /^AIza[0-9A-Za-z_-]{20,}$/u.test(value);

/** A browser-restricted key is returned only to the trusted map renderer, never to the app server. */
export class CivilizationMapsBrowserKeyStore {
  private readonly legacyFile: string;

  constructor(private readonly input: {
    userDataPath: string;
    storage: ProviderCredentialKeyStoragePort;
  }) {
    this.legacyFile = path.join(input.userDataPath, "provider-connections", "civilization-maps-browser.dpapi");
  }

  private fileFor(profileId: string): string {
    if (!profileId || profileId.length > 320) throw new Error("account_required");
    const digest = createHash("sha256").update(profileId).digest("hex");
    return path.join(this.input.userDataPath, "provider-connections", `civilization-maps-browser-${digest}.dpapi`);
  }

  read(profileId: string, accountType: "developer" | "user"): { key: string | null; hasRecord: boolean } {
    const file = this.fileFor(profileId);
    if (!existsSync(file) && !(accountType === "developer" && existsSync(this.legacyFile))) {
      return { key: null, hasRecord: false };
    }
    if (!this.input.storage.isEncryptionAvailable()) throw new Error("storage_unavailable");
    const legacy = !existsSync(file);
    const bytes = readFileSync(legacy ? this.legacyFile : file);
    if (bytes.byteLength > 4096) throw new Error("storage_unavailable");
    const record = JSON.parse(this.input.storage.decryptString(bytes)) as Stored | LegacyStored;
    if ((legacy
      ? record.version !== 1
      : record.version !== 2 || record.profileId !== profileId) ||
        (record.key !== null && !validCivilizationMapsBrowserKey(record.key))) {
      throw new Error("storage_unavailable");
    }
    return { key: record.key, hasRecord: true };
  }

  save(profileId: string, value: unknown): void {
    const key = typeof value === "string" ? value.trim() : value;
    if (!validCivilizationMapsBrowserKey(key)) throw new Error("invalid_key_format");
    this.write(profileId, key);
  }

  clear(profileId: string): void { this.write(profileId, null); }

  private write(profileId: string, key: string | null): void {
    if (!this.input.storage.isEncryptionAvailable()) throw new Error("storage_unavailable");
    const file = this.fileFor(profileId);
    let temporary: string | null = null;
    try {
      const encrypted = this.input.storage.encryptString(JSON.stringify({ version: 2, profileId, key } satisfies Stored));
      mkdirSync(path.dirname(file), { recursive: true });
      temporary = `${file}.${randomBytes(8).toString("hex")}.tmp`;
      writeFileSync(temporary, encrypted, { flag: "wx", mode: 0o600 });
      renameSync(temporary, file);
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
