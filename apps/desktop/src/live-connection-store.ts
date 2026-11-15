import { createHash, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { probeManagedAgent } from "./managed-agent-client";
import { probeGeminiPublicContext } from "./gemini-public-context-probe";
import { cancelManagedConversation, continueManagedConversation, deleteManagedConversation, startManagedConversation, type ManagedConversationResult } from "./managed-agent-conversation";
import type { ProviderCredentialKeyStoragePort } from "./provider-credential-key";
import { LIVE_CONNECTION_MODELS, MANAGED_CONVERSATION_TURN_PATTERN, type LiveConnectionModel, type LiveConnectionResult, type LiveConnectionState, type ManagedConversationView } from "../../../shared/desktop-live-connection";

export const validLiveConnectionKey = (value: unknown): value is string =>
  typeof value === "string" && /^sk-[A-Za-z0-9_-]{16,1020}$/.test(value);
export const validGeminiConnectionKey = (value: unknown): value is string =>
  typeof value === "string" && value.length >= 16 && value.length <= 1024 &&
  !/[^\x21-\x7E]/.test(value);
type Stored = { version: 1; profile: string; key: string | null };
type StoredGemini = { version: 1; profile: string; provider: "gemini"; key: string | null };

/** Main-process only; no secret-returning IPC, HTTP route, renderer storage or logs. */
export class LiveConnectionStore {
  private closing = false;
  private revision = new Map<string, number>();
  private geminiRevision = new Map<string, number>();
  private geminiReflectionProbes = new Map<string, AbortController>();
  private conversations = new Map<string, { ownerSession: string; providerSession: string; revision: number; lastTurnId: string; messages: ManagedConversationView["messages"] }>();
  private conversationBusy = new Set<string>();
  private inflight = new Map<string, { ownerSession: string; turnId: string; key: string; controller: AbortController; providerSession?: string; stopped: boolean }>();
  private preStopped = new Map<string, { ownerSession: string; turnId: string; expiresAt: number }>();
  private probes = new Set<{ profile: string; controller: AbortController; result: Promise<Awaited<ReturnType<typeof probeManagedAgent>>> }>();
  constructor(private input: {
    userDataPath: string; storage: ProviderCredentialKeyStoragePort;
    launcherKey?: string; fetchImpl?: typeof fetch; quitCleanupTimeoutMs?: number;
  }) {}
  private location(profile: string) {
    if (!profile || profile.length > 320) throw Error("invalid_profile");
    const hash = createHash("sha256").update(profile).digest("hex");
    return path.join(this.input.userDataPath, "provider-connections", `${hash}.dpapi`);
  }
  private geminiLocation(profile: string) {
    return this.location(profile).replace(/\.dpapi$/, ".gemini.dpapi");
  }
  private readGemini(profile: string): StoredGemini | null {
    const file = this.geminiLocation(profile);
    if (!existsSync(file)) return null;
    if (!this.input.storage.isEncryptionAvailable()) throw Error("storage_unavailable");
    const bytes = readFileSync(file);
    if (bytes.length > 16384) throw Error("storage_unavailable");
    const record = JSON.parse(this.input.storage.decryptString(bytes)) as StoredGemini;
    if (record.version !== 1 || record.profile !== profile || record.provider !== "gemini" ||
        (record.key !== null && !validGeminiConnectionKey(record.key))) throw Error("storage_unavailable");
    return record;
  }
  inspectGemini(profile: string): LiveConnectionState {
    const record = this.readGemini(profile);
    return { configured: Boolean(record?.key), source: record?.key ? "saved" : "none" };
  }
  geminiKeyForProfile(profile: string): string | null {
    return this.readGemini(profile)?.key ?? null;
  }
  saveGemini(profile: string, key: unknown): LiveConnectionResult {
    if (typeof key !== "string" || !validGeminiConnectionKey(key.trim()))
      return { ok: false, code: "gemini_invalid_key_format" };
    return this.writeGemini(profile, key.trim(), "gemini_saved");
  }
  disconnectGemini(profile: string): LiveConnectionResult {
    return this.writeGemini(profile, null, "gemini_disconnected");
  }
  private writeGemini(profile: string, key: string | null,
    code: "gemini_saved" | "gemini_disconnected"): LiveConnectionResult {
    if (this.closing) return { ok: false, code: "request_rejected" };
    let temporary: string | undefined;
    try {
      if (!this.input.storage.isEncryptionAvailable()) throw Error("storage_unavailable");
      const file = this.geminiLocation(profile);
      const bytes = this.input.storage.encryptString(JSON.stringify({ version: 1, profile, provider: "gemini", key }));
      mkdirSync(path.dirname(file), { recursive: true });
      temporary = `${file}.${randomBytes(8).toString("hex")}.tmp`;
      writeFileSync(temporary, bytes, { flag: "wx", mode: 0o600 });
      renameSync(temporary, file);
      this.geminiRevision.set(profile, (this.geminiRevision.get(profile) ?? 0) + 1);
      this.geminiReflectionProbes.get(profile)?.abort();
      return { ok: true, code, state: this.inspectGemini(profile) };
    } catch { return { ok: false, code: "storage_unavailable" }; }
    finally { if (temporary) { try { rmSync(temporary, { force: true }); } catch { /* Do not expose paths. */ } } }
  }
  async testGemini(profile: string): Promise<LiveConnectionResult> {
    if (this.closing) return { ok: false, code: "request_rejected" };
    const revision = this.geminiRevision.get(profile) ?? 0;
    let key: string | null;
    try { key = this.geminiKeyForProfile(profile); }
    catch { return { ok: false, code: "storage_unavailable" }; }
    if (!key) return { ok: false, code: "gemini_missing_key" };
    try {
      const response = await (this.input.fetchImpl ?? fetch)(
        "https://generativelanguage.googleapis.com/v1beta/models?pageSize=1", {
          method: "GET", headers: { "x-goog-api-key": key },
          redirect: "error", signal: AbortSignal.timeout(10000),
        });
      // A provider body may contain arbitrary data. The renderer only needs a status.
      await response.body?.cancel();
      if (revision !== (this.geminiRevision.get(profile) ?? 0))
        return { ok: false, code: "account_changed" };
      return { ok: response.ok, code: response.ok ? "gemini_test_confirmed" :
        response.status === 400 || response.status === 401 ? "gemini_authentication_failed" :
        response.status === 403 ? "gemini_permission_denied" :
        response.status === 429 ? "gemini_rate_limited" : "gemini_provider_error",
        state: this.inspectGemini(profile) };
    } catch { return { ok: false, code: "gemini_network_error" }; }
  }
  async testGeminiPublicContext(profile: string): Promise<LiveConnectionResult> {
    if (this.closing) return { ok: false, code: "request_rejected" };
    if (this.geminiReflectionProbes.has(profile)) return { ok: false, code: "gemini_reflection_busy" };
    const revision = this.geminiRevision.get(profile) ?? 0;
    let key: string | null;
    try { key = this.geminiKeyForProfile(profile); }
    catch { return { ok: false, code: "storage_unavailable" }; }
    if (!key) return { ok: false, code: "gemini_missing_key" };
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 120_000);
    this.geminiReflectionProbes.set(profile, controller);
    try {
      const outcome = await probeGeminiPublicContext({ key, fetchImpl: this.input.fetchImpl,
        signal: controller.signal });
      if (this.closing || revision !== (this.geminiRevision.get(profile) ?? 0))
        return { ok: false, code: "account_changed" };
      if (outcome.ok) return { ok: true, code: "gemini_reflection_confirmed",
        geminiComparison: outcome.comparison };
      return { ok: false, code: outcome.code === "authentication_failed" ? "gemini_authentication_failed" :
        outcome.code === "permission_denied" ? "gemini_permission_denied" :
        outcome.code === "rate_limited" ? "gemini_rate_limited" :
        outcome.code === "network_error" ? "gemini_network_error" :
        outcome.code === "interrupted" ? "gemini_reflection_interrupted" :
        outcome.code === "invalid_response" ? "gemini_reflection_invalid_response" :
          "gemini_provider_error", geminiProviderHttpStatus: outcome.providerHttpStatus };
    } finally {
      clearTimeout(timeout);
      if (this.geminiReflectionProbes.get(profile) === controller)
        this.geminiReflectionProbes.delete(profile);
    }
  }
  private read(profile: string): Stored | null {
    const file = this.location(profile);
    if (!existsSync(file)) return null;
    if (!this.input.storage.isEncryptionAvailable()) throw Error("storage_unavailable");
    const bytes = readFileSync(file);
    if (bytes.length > 16384) throw Error("storage_unavailable");
    const record = JSON.parse(this.input.storage.decryptString(bytes)) as Stored;
    if (record.version !== 1 || record.profile !== profile ||
        (record.key !== null && !validLiveConnectionKey(record.key))) throw Error("storage_unavailable");
    return record;
  }
  keyForProfile(profile: string, allowLauncherKey = false): string | null {
    const record = this.read(profile);
    return record ? record.key : allowLauncherKey ? this.input.launcherKey?.trim() || null : null;
  }
  inspect(profile: string, allowLauncherKey = false): LiveConnectionState {
    const record = this.read(profile);
    return record ? { configured: Boolean(record.key), source: record.key ? "saved" : "none" }
      : { configured: Boolean(allowLauncherKey && this.input.launcherKey?.trim()),
          source: allowLauncherKey && this.input.launcherKey?.trim() ? "launcher" : "none" };
  }
  save(profile: string, key: unknown, allowLauncherKey = false): LiveConnectionResult {
    if (typeof key !== "string" || !validLiveConnectionKey(key.trim())) return { ok: false, code: "invalid_key_format" };
    return this.write(profile, key.trim(), "saved", allowLauncherKey);
  }
  disconnect(profile: string, allowLauncherKey = false): LiveConnectionResult {
    // Persist a tombstone so removing a saved key never silently selects the launcher key.
    return this.write(profile, null, "disconnected", allowLauncherKey);
  }
  private write(profile: string, key: string | null, code: "saved" | "disconnected",
    allowLauncherKey: boolean): LiveConnectionResult {
    if (this.closing) return { ok: false, code: "request_rejected" };
    let temporary: string | undefined;
    try {
      if (!this.input.storage.isEncryptionAvailable()) throw Error("storage_unavailable");
      const prior = this.conversations.get(profile);
      const priorKey = prior ? this.keyForProfile(profile, allowLauncherKey) : null;
      const file = this.location(profile);
      const bytes = this.input.storage.encryptString(JSON.stringify({ version: 1, profile, key }));
      mkdirSync(path.dirname(file), { recursive: true });
      temporary = `${file}.${randomBytes(8).toString("hex")}.tmp`;
      writeFileSync(temporary, bytes, { flag: "wx", mode: 0o600 });
      renameSync(temporary, file);
      this.revision.set(profile, (this.revision.get(profile) ?? 0) + 1);
      this.conversations.delete(profile);
      const pending = this.inflight.get(profile);
      for (const probe of this.probes) if (probe.profile === profile) probe.controller.abort();
      if (pending) {
        pending.stopped = true;
        pending.controller.abort();
        if (pending.providerSession) {
          const sessionId = pending.providerSession;
          void cancelManagedConversation({ key: pending.key, sessionId, fetchImpl: this.input.fetchImpl })
            .then(() => deleteManagedConversation({ key: pending.key, sessionId, fetchImpl: this.input.fetchImpl }));
        }
      }
      if (prior && priorKey) void deleteManagedConversation({ key: priorKey, sessionId: prior.providerSession, fetchImpl: this.input.fetchImpl });
      return { ok: true, code, state: this.inspect(profile) };
    } catch {
      return { ok: false, code: "storage_unavailable" };
    } finally { if (temporary) { try { rmSync(temporary, { force: true }); } catch { /* Never serialize filesystem errors. */ } } }
  }
  async test(profile: string, model: LiveConnectionModel, allowLauncherKey = false): Promise<LiveConnectionResult> {
    if (!(LIVE_CONNECTION_MODELS as readonly string[]).includes(model)) return { ok: false, code: "request_rejected" };
    const revision = this.revision.get(profile) ?? 0;
    try {
      const key = this.keyForProfile(profile, allowLauncherKey);
      if (!key) return { ok: false, code: "missing_key" };
      const response = await (this.input.fetchImpl ?? fetch)(`https://api.openai.com/v1/models/${model}`, {
        method: "GET", headers: { Authorization: `Bearer ${key}` },
        redirect: "error", signal: AbortSignal.timeout(10000),
      });
      // Do not return arbitrary provider bodies, which may quote credentials.
      await response.body?.cancel();
      if (revision !== (this.revision.get(profile) ?? 0)) return { ok: false, code: "account_changed" };
      return { ok: response.ok, code: response.ok ? "model_access_confirmed" :
        response.status === 401 ? "authentication_failed" :
        response.status === 403 || response.status === 404 ? "model_access_denied" :
        response.status === 429 ? "rate_limited" : "provider_error", state: this.inspect(profile, allowLauncherKey) };
    } catch { return { ok: false, code: "network_error" }; }
  }
  async testChat(profile: string, allowLauncherKey = false): Promise<LiveConnectionResult> {
    if (this.closing) return { ok: false, code: "request_rejected" };
    const revision = this.revision.get(profile) ?? 0;
    let key: string | null;
    try { key = this.keyForProfile(profile, allowLauncherKey); } catch { return { ok: false, code: "storage_unavailable" }; }
    if (!key) return { ok: false, code: "missing_key" };
    const controller = new AbortController();
    const result = probeManagedAgent({ key, fetchImpl: this.input.fetchImpl, signal: controller.signal });
    const probe = { profile, controller, result };
    this.probes.add(probe);
    try {
      const outcome = await result;
      if (revision !== (this.revision.get(profile) ?? 0) || this.closing)
        return { ok: false, code: "account_changed", cleanupConfirmed: outcome.cleanupConfirmed === true };
      return { ...outcome, state: this.inspect(profile, allowLauncherKey) };
    } finally { this.probes.delete(probe); }
  }
  conversationView(profile: string, ownerSession: string, allowLauncherKey = false): ManagedConversationView {
    const current = this.conversations.get(profile);
    if (current && current.ownerSession !== ownerSession) {
      this.conversations.delete(profile);
      try {
        const key = this.keyForProfile(profile, allowLauncherKey);
        if (key) void deleteManagedConversation({ key, sessionId: current.providerSession, fetchImpl: this.input.fetchImpl });
      } catch { /* Session is not exposed to the new account. */ }
    }
    const matching = this.conversations.get(profile);
    return { active: Boolean(matching), messages: matching ? [...matching.messages] : [] };
  }
  async clearConversation(profile: string, ownerSession: string, allowLauncherKey = false): Promise<LiveConnectionResult> {
    if (this.conversationBusy.has(profile)) return { ok: false, code: "conversation_busy" };
    const current = this.conversations.get(profile);
    if (current?.ownerSession !== ownerSession) return { ok: true, code: "conversation_cleared", conversation: this.conversationView(profile, ownerSession, allowLauncherKey) };
    this.conversations.delete(profile);
    let cleanupConfirmed = false;
    try {
      const key = this.keyForProfile(profile, allowLauncherKey);
      if (key) cleanupConfirmed = await deleteManagedConversation({ key, sessionId: current.providerSession, fetchImpl: this.input.fetchImpl });
    } catch { /* Local context remains cleared. */ }
    return { ok: true, code: "conversation_cleared", conversation: { active: false, messages: [] }, cleanupConfirmed };
  }
  async stopConversation(profile: string, ownerSession: string, turnId: unknown, allowLauncherKey = false): Promise<LiveConnectionResult> {
    if (typeof turnId !== "string" || !MANAGED_CONVERSATION_TURN_PATTERN.test(turnId)) return { ok: false, code: "request_rejected" };
    const pending = this.inflight.get(profile);
    if (!pending) {
      const finished = this.conversations.get(profile);
      if (finished?.ownerSession === ownerSession && finished.lastTurnId === turnId) {
        return this.clearConversation(profile, ownerSession, allowLauncherKey);
      }
      if (finished) return { ok: false, code: "request_rejected" };
      this.preStopped.set(profile, { ownerSession, turnId, expiresAt: Date.now() + 60_000 });
      return { ok: true, code: "conversation_stopped", conversation: { active: false, messages: [] }, cleanupConfirmed: false };
    }
    if (pending.ownerSession !== ownerSession || pending.turnId !== turnId) return { ok: false, code: "request_rejected" };
    pending.stopped = true;
    pending.controller.abort();
    const current = this.conversations.get(profile);
    if (current?.ownerSession === ownerSession) this.conversations.delete(profile);
    const sessionId = pending.providerSession ?? current?.providerSession;
    const cancelled = sessionId ? await cancelManagedConversation({ key: pending.key, sessionId, fetchImpl: this.input.fetchImpl }) : false;
    const deleted = sessionId ? await deleteManagedConversation({ key: pending.key, sessionId, fetchImpl: this.input.fetchImpl }) : false;
    return { ok: true, code: "conversation_stopped", conversation: { active: false, messages: [] },
      cleanupConfirmed: cancelled && deleted };
  }
  /** Normal-quit cleanup; an abrupt process exit cannot confirm remote deletion. */
  async closeAllConversations(): Promise<boolean> {
    this.closing = true;
    for (const controller of this.geminiReflectionProbes.values()) controller.abort();
    this.preStopped.clear();
    const probes = [...this.probes];
    for (const probe of probes) probe.controller.abort();
    const profiles = new Set([...this.inflight.keys(), ...this.conversations.keys()]);
    const conversationCleanup = Promise.all([...profiles].map(async profile => {
      const pending = this.inflight.get(profile);
      try {
        const result = pending
          ? await this.stopConversation(profile, pending.ownerSession, pending.turnId, true)
          : await this.clearConversation(profile, this.conversations.get(profile)!.ownerSession, true);
        return result.ok && result.cleanupConfirmed === true;
      } catch { return false; }
    }));
    const probeCleanup = Promise.all(probes.map(probe => probe.result.then(
      result => result.cleanupConfirmed === true, () => false)));
    const cleanup = Promise.all([conversationCleanup, probeCleanup]).then(
      ([conversations, probeOutcomes]) => conversations.every(Boolean) && probeOutcomes.every(Boolean));
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([cleanup, new Promise<boolean>(resolve => {
        timer = setTimeout(() => resolve(false), this.input.quitCleanupTimeoutMs ?? 12_000);
      })]);
    } finally { if (timer) clearTimeout(timer); }
  }
  async sendConversation(profile: string, ownerSession: string, prompt: unknown, turnId: unknown,
    allowLauncherKey = false): Promise<LiveConnectionResult> {
    if (this.closing) return { ok: false, code: "request_rejected" };
    if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 8_000 ||
        typeof turnId !== "string" || !MANAGED_CONVERSATION_TURN_PATTERN.test(turnId)) return { ok: false, code: "request_rejected" };
    const stopped = this.preStopped.get(profile);
    if (stopped && stopped.expiresAt <= Date.now()) this.preStopped.delete(profile);
    else if (stopped?.ownerSession === ownerSession && stopped.turnId === turnId) {
      this.preStopped.delete(profile);
      return { ok: false, code: "conversation_stopped" };
    }
    if (this.conversationBusy.has(profile)) return { ok: false, code: "conversation_busy" };
    this.conversationBusy.add(profile);
    const revision = this.revision.get(profile) ?? 0;
    let pending: { ownerSession: string; turnId: string; key: string; controller: AbortController; providerSession?: string; stopped: boolean } | undefined;
    try {
      const key = this.keyForProfile(profile, allowLauncherKey);
      if (!key) return { ok: false, code: "missing_key" };
      pending = { ownerSession, turnId, key, controller: new AbortController(), providerSession: undefined, stopped: false };
      this.inflight.set(profile, pending);
      const existing = this.conversations.get(profile);
      if (existing && existing.ownerSession !== ownerSession) {
        this.conversations.delete(profile);
        void deleteManagedConversation({ key, sessionId: existing.providerSession, fetchImpl: this.input.fetchImpl });
      }
      const current = this.conversations.get(profile);
      pending.providerSession = current?.providerSession;
      const result: ManagedConversationResult = current
        ? await continueManagedConversation({ key, sessionId: current.providerSession, prompt,
            idempotencyKey: randomBytes(16).toString("hex"), fetchImpl: this.input.fetchImpl,
            signal: pending.controller.signal, personalNativeClock: true })
        : await startManagedConversation({ key, prompt, fetchImpl: this.input.fetchImpl, signal: pending.controller.signal,
            onSessionId: id => {
              pending!.providerSession = id;
              if (pending!.stopped) {
                void cancelManagedConversation({ key, sessionId: id, fetchImpl: this.input.fetchImpl })
                  .then(() => deleteManagedConversation({ key, sessionId: id, fetchImpl: this.input.fetchImpl }));
              }
            } });
      if (revision !== (this.revision.get(profile) ?? 0)) {
        if (result.ok) void deleteManagedConversation({ key, sessionId: result.sessionId, fetchImpl: this.input.fetchImpl });
        return { ok: false, code: "account_changed" };
      }
      if (pending.stopped) {
        if (result.ok) void deleteManagedConversation({ key, sessionId: result.sessionId, fetchImpl: this.input.fetchImpl });
        return { ok: false, code: "conversation_stopped" };
      }
      if (result.ok === false) {
        // A follow-up may have been accepted before the stream failed. Never retry that session implicitly.
        if (current) {
          this.conversations.delete(profile);
          void deleteManagedConversation({ key, sessionId: current.providerSession, fetchImpl: this.input.fetchImpl });
        }
        const code = result.code === "invalid_request" ? "request_rejected" :
          result.code === "permission_denied" ? "conversation_permission_denied" :
          result.code === "incomplete" ? "conversation_incomplete" :
          result.code === "mcp_unavailable" ? "provider_error" : result.code;
        return { ok: false, code, diagnostic: result.code === "incomplete" ? result.diagnostic : undefined };
      }
      const messages = [...(current?.messages ?? []), { role: "user" as const, text: prompt, turnId },
        { role: "assistant" as const, text: result.text, turnId,
          ...(result.nativeToolObservation ? { nativeToolObservation: result.nativeToolObservation } : {}),
          ...(result.publicContextMcpTools?.length ? { publicContextMcpTools: result.publicContextMcpTools } : {}),
          ...(result.codexHandoffProposal ? { codexHandoffProposal: result.codexHandoffProposal } : {}) }].slice(-16);
      this.conversations.set(profile, { ownerSession, providerSession: result.sessionId, revision, lastTurnId: turnId, messages });
      return { ok: true, code: "conversation_ready", conversation: this.conversationView(profile, ownerSession) };
    } catch { return { ok: false, code: revision !== (this.revision.get(profile) ?? 0) ? "account_changed" :
      pending?.stopped ? "conversation_stopped" : "network_error" }; }
    finally { this.conversationBusy.delete(profile); this.inflight.delete(profile); }
  }
}
