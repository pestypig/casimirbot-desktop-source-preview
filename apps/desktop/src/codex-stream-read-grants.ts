import { createHash, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { discordPersonalStreamIdSchema, discordStreamSourceRef } from "../../../shared/discord-stream-selection";
import type { ProviderCredentialKeyStoragePort } from "./provider-credential-key";

export type CodexStreamReadGrant = Readonly<{
  sourceRef: string; threadId: string; title: string;
  helixConversationId: string | null; grantedAt: string;
  contractRequestId?: string; expiresAt?: string;
}>;

export const isCodexStreamRoomId = (roomId: string): boolean =>
  /^(?:shared_realtime_room:)?[0-9a-f-]{36}$/u.test(roomId) ||
  discordPersonalStreamIdSchema.safeParse(roomId).success;

type Stored = { version: 1; profileId: string; deviceId: string;
  grants: CodexStreamReadGrant[];
  resumeSelection?: { roomId: string; mode: "all" | "selected"; sourceRefs: string[];
    approvalId: string; expiresAt: string; durationHours: 1 | 8 | 24 } | null };

/** Owner-approved, read-only exact-chat grants. DPAPI keeps the local list
 * bound to the Windows profile. A device reset or account sign-out erases it. */
export class CodexStreamReadGrants {
  private readonly file: string;
  private invalidated = false;
  readonly deviceRef: string;
  constructor(private readonly input: { userDataPath: string; deviceId: string;
    storage: ProviderCredentialKeyStoragePort }) {
    this.file = path.join(input.userDataPath, "security", "codex-stream-read-grants.dpapi");
    this.deviceRef = `desktop:${createHash("sha256").update(input.deviceId).digest("hex")}`;
  }

  private read(profileId: string): Stored {
    if (this.invalidated) throw new Error("codex_stream_grants_invalidated");
    if (!this.input.storage.isEncryptionAvailable()) throw new Error("codex_stream_storage_unavailable");
    if (!existsSync(this.file)) return { version: 1, profileId,
      deviceId: this.input.deviceId, grants: [] };
    const bytes = readFileSync(this.file);
    if (bytes.length > 32_768) throw new Error("codex_stream_storage_invalid");
    const value = JSON.parse(this.input.storage.decryptString(bytes)) as Stored;
    if (value?.version !== 1 || value.profileId !== profileId ||
        value.deviceId !== this.input.deviceId || !Array.isArray(value.grants)) {
      this.clear();
      return { version: 1, profileId, deviceId: this.input.deviceId, grants: [] };
    }
    return value;
  }

  private write(value: Stored) {
    if (!this.input.storage.isEncryptionAvailable()) throw new Error("codex_stream_storage_unavailable");
    const bytes = this.input.storage.encryptString(JSON.stringify(value));
    mkdirSync(path.dirname(this.file), { recursive: true });
    const temporary = `${this.file}.${randomBytes(8).toString("hex")}.tmp`;
    try {
      writeFileSync(temporary, bytes, { flag: "wx", mode: 0o600 });
      renameSync(temporary, this.file);
    } catch (error) {
      // A stale resume preference must never survive a failed Stop or switch.
      // Retire all local grants if their protected record cannot be updated.
      this.clear();
      throw error;
    } finally { try { rmSync(temporary, { force: true }); } catch { /* best effort */ } }
  }

  list(profileId: string): CodexStreamReadGrant[] {
    return this.read(profileId).grants.filter(grant =>
      /^codex-thread:[0-9a-f-]{36}$/u.test(grant.sourceRef) &&
      grant.sourceRef === `codex-thread:${grant.threadId}` &&
      grant.title.length > 0 && grant.title.length <= 120 &&
      (grant.expiresAt === undefined ||
        Number.isFinite(Date.parse(grant.expiresAt)) &&
        Date.parse(grant.expiresAt) > Date.now())).slice(0, 32);
  }

  add(profileId: string, link: string, title: string,
    helixConversationId: string | null,
    contract?: { requestId: string; expiresAt: string }): CodexStreamReadGrant {
    const sourceRef = discordStreamSourceRef(link);
    if (!sourceRef || !title.trim() || title.trim().length > 120 ||
        helixConversationId && (helixConversationId.length > 320 ||
          !/^[A-Za-z0-9:._-]+$/u.test(helixConversationId)) ||
        contract && (!/^[0-9a-f-]{36}$/iu.test(contract.requestId) ||
          !Number.isFinite(Date.parse(contract.expiresAt)) ||
          Date.parse(contract.expiresAt) <= Date.now()))
      throw new Error("codex_stream_grant_invalid");
    const record = this.read(profileId);
    const grant = { sourceRef, threadId: sourceRef.slice("codex-thread:".length),
      title: title.trim(), helixConversationId,
      grantedAt: new Date().toISOString(),
      ...(contract ? { contractRequestId: contract.requestId,
        expiresAt: contract.expiresAt } : {}) };
    record.grants = [...record.grants.filter(item => item.sourceRef !== sourceRef &&
      (item.expiresAt === undefined || Date.parse(item.expiresAt) > Date.now())),
      grant].slice(-32);
    this.write(record);
    return grant;
  }

  revoke(profileId: string, sourceRef: string): boolean {
    const record = this.read(profileId);
    const before = record.grants.length;
    record.grants = record.grants.filter(grant => grant.sourceRef !== sourceRef);
    if (record.resumeSelection?.sourceRefs.includes(sourceRef)) record.resumeSelection = null;
    if (record.grants.length !== before) this.write(record);
    return record.grants.length !== before;
  }

  resumeSelection(profileId: string, roomId: string) {
    const record = this.read(profileId);
    const selection = record.resumeSelection;
    if (!selection || selection.roomId !== roomId ||
        !/^[0-9a-f-]{36}$/iu.test(selection.approvalId ?? "") ||
        ![1, 8, 24].includes(selection.durationHours) ||
        !Number.isFinite(Date.parse(selection.expiresAt ?? "")) ||
        Date.parse(selection.expiresAt) <= Date.now() ||
        !selection.sourceRefs.length || selection.sourceRefs.some(ref =>
          !this.list(profileId).some(grant => grant.sourceRef === ref))) return null;
    return { mode: selection.mode, sourceRefs: [...selection.sourceRefs],
      approvalId: selection.approvalId, expiresAt: selection.expiresAt,
      durationHours: selection.durationHours };
  }

  saveResumeSelection(profileId: string, roomId: string, mode: "all" | "selected",
    sourceRefs: string[], approval: { approvalId: string; expiresAt: string;
      durationHours: 1 | 8 | 24 }) {
    if (!isCodexStreamRoomId(roomId) || !["all", "selected"].includes(mode) ||
        !sourceRefs.length || sourceRefs.length > 32 ||
        new Set(sourceRefs).size !== sourceRefs.length ||
        !/^[0-9a-f-]{36}$/iu.test(approval.approvalId) ||
        ![1, 8, 24].includes(approval.durationHours) ||
        !Number.isFinite(Date.parse(approval.expiresAt)) ||
        Date.parse(approval.expiresAt) <= Date.now())
      throw new Error("codex_stream_resume_invalid");
    const record = this.read(profileId);
    if (sourceRefs.some(ref => !this.list(profileId).some(grant => grant.sourceRef === ref)))
      throw new Error("codex_stream_resume_grant_required");
    record.resumeSelection = { roomId, mode, sourceRefs: [...sourceRefs].sort(),
      approvalId: approval.approvalId, expiresAt: approval.expiresAt,
      durationHours: approval.durationHours };
    this.write(record);
  }

  clearResumeSelection(profileId: string, roomId: string) {
    const record = this.read(profileId);
    if (record.resumeSelection?.roomId !== roomId) return;
    record.resumeSelection = null;
    this.write(record);
  }

  has(profileId: string, sourceRef: string): boolean {
    // Contract grants require a fresh service review before use. Synchronous
    // callers cannot perform that check and must not inherit this authority.
    return this.list(profileId).some(grant => grant.sourceRef === sourceRef &&
      !grant.contractRequestId);
  }

  clear() {
    this.invalidated = true;
    try { rmSync(this.file, { force: true }); this.invalidated = false; }
    catch { /* This process fails closed if the old grant file cannot be removed. */ }
  }
}
