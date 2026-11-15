import fs from "node:fs";
import path from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";
import { desktopMcpClientRef } from "../../../server/auth/helix-desktop-mcp-identity";
import { PRIVATE_CLOCK_INSTALL_REVIEW, PRIVATE_INSTALL_DIRECTORY_REVISION } from "../../../shared/environment-private-install";
import predecessorReview from "../environment-packages/system-clock/reviewed-private.json";
import type { PrivateClockPermissionState } from "../../../shared/desktop-private-clock-permission";
import type { ActiveDesktopAccount } from "./active-account-session";
import type { PrivateEnvironmentState } from "../../../shared/desktop-environment-home";
import type { PrivateClockBrokerRequest, PrivateClockObservationAuthority } from "./environment-private-clock-broker";

const review = PRIVATE_CLOCK_INSTALL_REVIEW;
const recordSchema = z.object({
  schema: z.literal("casimirbot.private_clock_mcp_grant.v1"),
  ownerRef: z.string().regex(/^[a-f0-9]{64}$/),
  clientRef: z.string().regex(/^mcp_client:native_desktop:[a-f0-9]{64}$/),
  installationRef: z.string().regex(/^environment_installation:[a-f0-9-]{36}$/),
  grantRef: z.string().uuid(), artifactSha256: z.literal(review.archiveSha256),
  reviewRevision: z.literal(review.policyRevision), expiresAt: z.literal(review.expiresAt),
}).strict();
const predecessorRecordSchema = recordSchema.extend({
  reviewRevision: z.literal(predecessorReview.policyRevision),
  expiresAt: z.literal(predecessorReview.expiresAt),
});
type Grant = z.infer<typeof recordSchema>;
type Identity<S> = { session: S; account: ActiveDesktopAccount };
const fail = (reason: string): never => { throw Error(`private_clock_permission_${reason}`); };

/** Single native-main writer under the desktop app lock. Stored permission is
 * not an execution receipt and does not defend against a hostile OS account.
 * No cookie/session secret or raw account identity is persisted here. */
export class PrivateClockMcpPermission<S extends object> {
  private revision = 0;
  private granting = false;
  private fenced = false;
  private invalidating = 0;
  private active?: { grantRef: string; abort: AbortController };
  private transport = new AbortController();
  constructor(private readonly input: {
    userDataPath: string; deviceId: string;
    enabled: () => boolean; transportReady: () => boolean;
    identity: () => Promise<Identity<S>>;
    inspectInstallation: (session: S) => Promise<PrivateEnvironmentState>;
    now?: () => number;
  }) {}
  private now() { return this.input.now?.() ?? Date.now(); }
  private file() {
    const root = this.input.userDataPath;
    if (!path.isAbsolute(root)) return fail("store_invalid");
    for (let current = root;; current = path.dirname(current)) {
      const stat = fs.lstatSync(current);
      if (!stat.isDirectory() || stat.isSymbolicLink()) return fail("store_invalid");
      if (path.dirname(current) === current) break;
    }
    return path.join(root, "private-clock-mcp-permission.json");
  }
  private load(): Grant | null {
    try {
      if (this.fenced) return fail("store_unavailable");
      const file = this.file(); if (!fs.existsSync(file)) return null;
      const stat = fs.lstatSync(file);
      if (!stat.isFile() || stat.isSymbolicLink() || stat.nlink !== 1 || stat.size > 4096) return fail("store_invalid");
      const value: unknown = JSON.parse(fs.readFileSync(file, "utf8"));
      if (value === null) return null;
      // The expired predecessor grant is inert under this review. Recognize
      // only its exact old schema so a fresh owner approval can replace it;
      // malformed or unknown records still fence the store.
      if (predecessorRecordSchema.safeParse(value).success) return null;
      return recordSchema.parse(value);
    } catch { this.active?.abort.abort(); return fail("store_unavailable"); }
  }
  private save(value: Grant | null) {
    let fd: number | undefined;
    try {
      const target = this.file();
      // Existing permission must be plain too, including before revocation.
      this.load();
      const pending = `${target}.${randomUUID()}.pending`;
      fd = fs.openSync(pending, "wx", 0o600); fs.writeFileSync(fd, JSON.stringify(value) + "\n"); fs.fsyncSync(fd);
      fs.closeSync(fd); fd = undefined; fs.renameSync(pending, target);
    } catch { this.fenced = true; this.active?.abort.abort(); return fail("persistence_unconfirmed"); }
    finally { if (fd !== undefined) fs.closeSync(fd); }
  }
  private async current(duringInvalidation = false) {
    if ((!duringInvalidation && this.invalidating) || !this.input.enabled() || this.fenced || this.now() >= Date.parse(review.expiresAt)) return fail("unavailable");
    const identity = await this.input.identity();
    if ((!duringInvalidation && this.invalidating) || !this.input.enabled() || identity.account.accountType !== "developer" || this.now() >= Date.parse(review.expiresAt)) return fail("unavailable");
    const clientRef = desktopMcpClientRef(this.input.deviceId, identity.account.profileId, identity.account.sessionId);
    const ownerRef = createHash("sha256").update(JSON.stringify([this.input.deviceId, identity.account.profileId])).digest("hex");
    return { ...identity, clientRef, ownerRef };
  }
  private matches(grant: Grant | null, who: Awaited<ReturnType<PrivateClockMcpPermission<S>["current"]>>) {
    return Boolean(grant && grant.ownerRef === who.ownerRef && grant.clientRef === who.clientRef && Date.parse(grant.expiresAt) > this.now());
  }
  async inspect(expectedSession: S): Promise<PrivateClockPermissionState> {
    const who = await this.current(); if (who.session !== expectedSession) return fail("session_changed");
    const grant = this.load(), allowed = this.matches(grant, who);
    return { schema: "casimirbot.private_clock_mcp_permission.v1", allowed, transportReady: this.input.transportReady(),
      installationRef: allowed ? grant!.installationRef : null, clientRef: who.clientRef, expiresAt: allowed ? grant!.expiresAt : null };
  }
  /** Called only from a validated main-frame Home action. The supplied ref is
   * an expected selection, checked against native installation and identity. */
  async grant(expectedSession: S, expectedInstallationRef: string): Promise<PrivateClockPermissionState> {
    if (this.granting) return fail("busy");
    this.granting = true; const revision = this.revision;
    try {
      const who = await this.current(); if (who.session !== expectedSession) return fail("session_changed");
      const installed = await this.input.inspectInstallation(who.session);
      const fresh = await this.current();
      if (revision !== this.revision || fresh.session !== who.session || fresh.clientRef !== who.clientRef ||
          installed.status !== "installed_stopped" || !installed.installAvailable || installed.installationRef !== expectedInstallationRef ||
          installed.packageId !== review.packageId || installed.version !== review.version || installed.artifactSha256 !== review.archiveSha256)
        return fail("selection_changed");
      const grant = recordSchema.parse({ schema: "casimirbot.private_clock_mcp_grant.v1", ownerRef: who.ownerRef,
        clientRef: who.clientRef, installationRef: expectedInstallationRef, grantRef: randomUUID(),
        artifactSha256: review.archiveSha256, reviewRevision: review.policyRevision, expiresAt: review.expiresAt });
      this.active?.abort.abort(); this.save(grant); this.active = { grantRef: grant.grantRef, abort: new AbortController() };
      return this.inspect(expectedSession);
    } finally { this.granting = false; }
  }
  /** Safety withdrawal needs no fresh positive identity, including sign-out. */
  revoke(): void { this.revision++; this.active?.abort.abort(); this.save(null); }
  /** Policy refresh cancels in-flight work but preserves a still-identical
   * account's saved consent. Sign-out/account replacement withdraws it. */
  async invalidateAccount(): Promise<void> {
    this.revision++; this.invalidating++; this.active?.abort.abort();
    try {
      const who = await this.current(true).catch(() => null), grant = this.load();
      if (!who || !this.matches(grant, who)) this.revoke();
      this.active = undefined;
    } finally { this.invalidating--; }
  }
  transportChanged(ready: boolean) {
    if (!ready) this.transport.abort();
    else if (this.transport.signal.aborted) this.transport = new AbortController();
  }
  async authorize(request: PrivateClockBrokerRequest): Promise<PrivateClockObservationAuthority<S>> {
    const who = await this.current(), grant = this.load();
    if (!this.input.transportReady() || this.transport.signal.aborted || !this.matches(grant, who) || !grant ||
        request.accountSessionId !== who.account.sessionId || request.clientRef !== who.clientRef || request.installationRef !== grant.installationRef)
      return fail("not_granted");
    if (this.active?.grantRef !== grant.grantRef) {
      this.active?.abort.abort(); this.active = { grantRef: grant.grantRef, abort: new AbortController() };
    }
    return { session: who.session, accountSessionId: who.account.sessionId, clientRef: who.clientRef,
      installationRef: grant.installationRef, grantRef: `clock_grant:${grant.grantRef}`,
      catalogSnapshotId: PRIVATE_INSTALL_DIRECTORY_REVISION, expiresAt: grant.expiresAt,
      revoked: AbortSignal.any([this.active.abort.signal, this.transport.signal]) };
  }
}
