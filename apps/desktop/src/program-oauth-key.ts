import { randomBytes, randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync,
  writeFileSync } from "node:fs";
import path from "node:path";
import type { ProviderCredentialKeyStoragePort } from "./provider-credential-key";

const keyPattern = /^[A-Za-z0-9_-]{43}$/u;
const validKey = (value: unknown): value is string =>
  typeof value === "string" && keyPattern.test(value) &&
  Buffer.from(value, "base64url").length === 32;

/** Dedicated DPAPI-backed key for the finite native program OAuth grant. */
export function loadOrCreateDesktopProgramOAuthKey(input: {
  userDataPath: string; storage: ProviderCredentialKeyStoragePort;
}): string {
  if (!input.storage.isEncryptionAvailable()) throw new Error("program_oauth_key_unavailable");
  const filePath = path.join(path.resolve(input.userDataPath), "security", "program-oauth-key.dpapi");
  if (existsSync(filePath)) {
    try {
      const parsed = JSON.parse(input.storage.decryptString(readFileSync(filePath))) as
        Record<string, unknown>;
      if (parsed.schema !== "casimir.program_oauth_key.v1" || !validKey(parsed.key))
        throw new Error("invalid");
      return parsed.key;
    } catch { throw new Error("program_oauth_key_invalid"); }
  }
  const key = randomBytes(32).toString("base64url");
  const encrypted = input.storage.encryptString(JSON.stringify({
    schema: "casimir.program_oauth_key.v1", key,
  }));
  mkdirSync(path.dirname(filePath), { recursive: true });
  const temporary = `${filePath}.${randomUUID()}.tmp`;
  try {
    writeFileSync(temporary, encrypted, { flag: "wx", mode: 0o600, flush: true });
    renameSync(temporary, filePath);
  } finally { rmSync(temporary, { force: true }); }
  return key;
}
