import frozenReview from '../environment-packages/developer-starter/reviewed-local-cold.json';
import { reviewedConnectorImportStateSchema, type ReviewedConnectorImportState } from '../../../shared/reviewed-connector-import';
import { sameActiveDesktopAccountSession, type ActiveDesktopAccount } from './active-account-session';
import { EnvironmentPackageInstallationStore } from './environment-package-installation';
import { EnvironmentPackageInstallError, validateReviewedPackage, validateReviewedPackageIdentity,
  type ReviewedEnvironmentPackage } from './environment-package-archive';

// The frozen source review admits private COLD STORAGE of these exact bytes.
// It is not publisher identity, distribution clearance or runtime authority.
const REVIEW: ReviewedEnvironmentPackage = { ...frozenReview,
  schema: 'casimirbot.environment_package_review.v1', privateOnly: true };
type Context = { account: ActiveDesktopAccount; deviceId: string; epoch: number; current: () => boolean };
export type ReviewedImportConfirmation = Readonly<{ operation: 'import' | 'remove'; packageId: string;
  version: string; artifactSha256: string }>;
const fail = (code: string): never => { throw new EnvironmentPackageInstallError(code); };
const state = (status: ReviewedConnectorImportState['status'], extra: Partial<ReviewedConnectorImportState> = {}): ReviewedConnectorImportState =>
  reviewedConnectorImportStateSchema.parse({ schema: 'casimirbot.reviewed_connector_import.local.v1', prototype: true,
    packageId: REVIEW.packageId, version: REVIEW.version, artifactSha256: REVIEW.archiveSha256,
    reviewExpiresAt: REVIEW.expiresAt, status, installAvailable: false, removeAvailable: false,
    runtimeAvailable: false, connected: false, granted: false, ...extra });
export const unavailableReviewedConnectorImport = (error = 'reviewed_import_unavailable') => state('unavailable', { error });

/** Trusted native configuration only. Every method is cold-storage-only;
 * this class has no process runner, native entry resolver or execution method. */
export class NativeReviewedConnectorImport<S extends object> {
  private epoch = 0;
  private busy = false;
  constructor(private readonly input: {
    userDataPath: string; readDeviceId: () => string; featureEnabled: () => boolean;
    readAccount: (session: S) => Promise<ActiveDesktopAccount>;
    selectArchive: (session: S) => Promise<string | null>;
    confirm: (session: S, selection: ReviewedImportConfirmation) => Promise<boolean>;
    now?: () => Date;
  }) { validateReviewedPackageIdentity(REVIEW); }
  invalidate(): void { this.epoch++; }
  private now() { return this.input.now?.() ?? new Date(); }
  private installationAdmitted(): boolean {
    if (!this.input.featureEnabled()) return false;
    try { validateReviewedPackage(REVIEW, this.now()); return true; } catch { return false; }
  }
  private ensureCurrent(context: Context): void {
    if (context.epoch !== this.epoch || !context.current()) fail('reviewed_import_cancelled');
    if (this.input.readDeviceId() !== context.deviceId) fail('reviewed_import_identity_changed');
  }
  private async account(session: S): Promise<ActiveDesktopAccount> {
    let account: ActiveDesktopAccount;
    try { account = await this.input.readAccount(session); }
    catch { return fail('reviewed_import_account_required'); }
    if (!account || !/^account_session:[A-Za-z0-9-]{8,128}$/.test(account.sessionId) ||
        typeof account.profileId !== 'string' || !account.profileId || account.profileId.length > 320 ||
        !['user', 'developer'].includes(account.accountType)) return fail('reviewed_import_account_required');
    return Object.freeze({ ...account });
  }
  private async authorize(session: S, context: Context, install: boolean): Promise<void> {
    this.ensureCurrent(context);
    const current = await this.account(session);
    this.ensureCurrent(context);
    if (!sameActiveDesktopAccountSession(context.account, current)) fail('reviewed_import_identity_changed');
    if (install && !this.installationAdmitted()) fail('reviewed_import_not_admitted');
  }
  private store(session: S, context: Context) {
    const owner = { profileId: context.account.profileId, deviceId: context.deviceId };
    const validateOwner = (target: typeof owner) => {
      if (target.profileId !== owner.profileId || target.deviceId !== owner.deviceId) fail('reviewed_import_identity_changed');
    };
    return { owner, store: new EnvironmentPackageInstallationStore({
      userDataPath: this.input.userDataPath, now: () => this.now(),
      authorize: async (target, review) => {
        validateOwner(target);
        if (JSON.stringify(review) !== JSON.stringify(REVIEW)) fail('reviewed_import_review_mismatch');
        await this.authorize(session, context, true);
      },
      authorizeRemovalInspection: async target => { validateOwner(target); await this.authorize(session, context, false); },
      authorizeRemoval: async target => { validateOwner(target); await this.authorize(session, context, false); },
      // No execution route exists for this package ID. The controller operation
      // lease plus store writer lock serializes cold mutation. Never reuse this
      // fence if a future runtime owner can execute this package.
      stopAndFence: async (target, packageId) => {
        validateOwner(target); this.ensureCurrent(context);
        if (packageId !== REVIEW.packageId || !this.busy) fail('reviewed_import_review_mismatch');
        return () => {};
      },
    }) };
  }
  private async readState(session: S, context: Context, cancelled = false): Promise<ReviewedConnectorImportState> {
    const { store, owner } = this.store(session, context);
    const selected = await store.inspectForRemoval(owner, REVIEW);
    await this.authorize(session, context, false);
    const admitted = this.installationAdmitted();
    return state(selected ? 'installed_stopped' : (admitted ? 'not_installed' : 'unavailable'), {
      installAvailable: admitted, removeAvailable: Boolean(selected),
      ...(selected ? { installationRef: selected.installationRef } : {}),
      ...(!admitted && !selected ? { error: 'reviewed_import_not_admitted' } : {}),
      ...(cancelled ? { cancelled: true as const } : {}),
    });
  }
  private async run(session: S, current: () => boolean,
    action: (context: Context) => Promise<ReviewedConnectorImportState>): Promise<ReviewedConnectorImportState> {
    if (this.busy) return unavailableReviewedConnectorImport('reviewed_import_busy');
    this.busy = true;
    try {
      const epoch = this.epoch, deviceId = this.input.readDeviceId();
      if (!deviceId || deviceId.length > 160 || !current()) fail('reviewed_import_cancelled');
      const account = await this.account(session);
      const context = { account, deviceId, epoch, current };
      this.ensureCurrent(context);
      const result = await action(context);
      await this.authorize(session, context, false);
      return { ...result, installAvailable: result.installAvailable && this.installationAdmitted() };
    } catch (error) { return unavailableReviewedConnectorImport(error instanceof EnvironmentPackageInstallError
      ? error.code : 'reviewed_import_unavailable'); }
    finally { this.busy = false; }
  }
  inspect(session: S, current: () => boolean) { return this.run(session, current, context => this.readState(session, context)); }
  import(session: S, current: () => boolean) {
    return this.run(session, current, async context => {
      await this.authorize(session, context, true);
      const archive = await this.input.selectArchive(session);
      await this.authorize(session, context, true);
      if (archive === null) return this.readState(session, context, true);
      const approved = await this.input.confirm(session, { operation: 'import', packageId: REVIEW.packageId,
        version: REVIEW.version, artifactSha256: REVIEW.archiveSha256 });
      await this.authorize(session, context, true);
      if (!approved) return this.readState(session, context, true);
      const { store, owner } = this.store(session, context);
      const installed = await store.install(owner, REVIEW, archive);
      return state('installed_stopped', { installAvailable: this.installationAdmitted(), removeAvailable: true,
        installationRef: installed.installationRef });
    });
  }
  remove(session: S, current: () => boolean) {
    return this.run(session, current, async context => {
      const { store, owner } = this.store(session, context);
      const selected = await store.inspectForRemoval(owner, REVIEW);
      if (!selected) return this.readState(session, context);
      const approved = await this.input.confirm(session, { operation: 'remove', packageId: REVIEW.packageId,
        version: REVIEW.version, artifactSha256: REVIEW.archiveSha256 });
      await this.authorize(session, context, false);
      if (!approved) return this.readState(session, context, true);
      const removed = await store.remove(owner, REVIEW, selected.installationRef);
      return state('removed', { installAvailable: this.installationAdmitted(), codeFilesRemoved: removed.codeFilesRemoved,
        ...(removed.cleanupError ? { error: removed.cleanupError } : {}) });
    });
  }
}
