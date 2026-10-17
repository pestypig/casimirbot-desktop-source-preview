import { HELIX_ENVIRONMENT_PROBE_REQUEST_V1_SCHEMA, HELIX_SYSTEM_CLOCK_READ_CAPABILITY, helixEnvironmentConnectorProbeResultSchema } from
  "../../../shared/helix-environment-connector";
import type { ClockObservationReceipt } from "./environment-clock-observation-journal";
import type { PrivateEnvironmentDesktopOwner } from "./environment-private-desktop-owner";

const ref = /^[A-Za-z0-9:._-]{8,180}$/u;
const installation = /^environment_installation:[a-f0-9-]{36}$/u;
export type PrivateClockBrokerRequest = Readonly<{
  schema: "casimir_private_clock_observe_request/1";
  accountSessionId: string;
  clientRef: string;
  requestId: string;
  installationRef: string;
  expiresAt: string;
}>;

/** Internal service-to-native envelope only. Identity fields are assertions to
 * revalidate against current native authority, never grants or cookie inputs. */
export function parsePrivateClockBrokerRequest(value: unknown, now = Date.now()): PrivateClockBrokerRequest | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  if (Object.keys(v).length !== 6 || v.schema !== "casimir_private_clock_observe_request/1" ||
      typeof v.accountSessionId !== "string" || !/^account_session:[A-Za-z0-9-]{8,128}$/u.test(v.accountSessionId) ||
      typeof v.clientRef !== "string" || !ref.test(v.clientRef) ||
      typeof v.requestId !== "string" || !ref.test(v.requestId) ||
      typeof v.installationRef !== "string" || !installation.test(v.installationRef) ||
      typeof v.expiresAt !== "string") return null;
  const expiry = Date.parse(v.expiresAt);
  if (!Number.isFinite(expiry) || expiry <= now || expiry > now + 20_000) return null;
  return Object.freeze({ ...v }) as PrivateClockBrokerRequest;
}

export type PrivateClockBrokerHandler = (
  request: PrivateClockBrokerRequest, signal: AbortSignal,
) => Promise<ClockObservationReceipt>;

/** Native-owned permission, resolved from authenticated current state. Neither
 * the service request nor renderer can supply this object or its Session. */
export type PrivateClockObservationAuthority<S extends object> = Readonly<{
  session: S;
  accountSessionId: string;
  clientRef: string;
  installationRef: string;
  grantRef: string;
  catalogSnapshotId: string;
  expiresAt: string;
  revoked: AbortSignal;
}>;

export function createPrivateClockBrokerHandler<S extends object>(input: {
  owner: Pick<PrivateEnvironmentDesktopOwner<S>, "prepareAndObserve">;
  authorize: (request: PrivateClockBrokerRequest) => Promise<PrivateClockObservationAuthority<S>>;
  now?: () => number;
}): PrivateClockBrokerHandler {
  const now = input.now ?? Date.now;
  const denied = (): never => { throw Error("private_clock_broker_authority_inactive"); };
  return async (value, signal) => {
    const request = parsePrivateClockBrokerRequest(value, now());
    if (!request || signal.aborted) return denied();
    const inspect = async () => {
      const authority = await input.authorize(request);
      if (signal.aborted || authority.revoked.aborted ||
          authority.accountSessionId !== request.accountSessionId || authority.clientRef !== request.clientRef ||
          authority.installationRef !== request.installationRef || !authority.session ||
          !ref.test(authority.grantRef) || !ref.test(authority.catalogSnapshotId) ||
          !Number.isFinite(Date.parse(authority.expiresAt)) || Date.parse(authority.expiresAt) <= now() ||
          Date.parse(request.expiresAt) <= now()) return denied();
      // Do not let later mutation of a resolver-owned object alter our binding.
      return Object.freeze({ ...authority });
    };
    const authority = await inspect();
    const abort = new AbortController(), cancel = () => abort.abort();
    const expiry = Math.min(Date.parse(request.expiresAt), Date.parse(authority.expiresAt));
    const timer = setTimeout(cancel, Math.max(0, expiry - now()));
    signal.addEventListener("abort", cancel, { once: true });
    authority.revoked.addEventListener("abort", cancel, { once: true });
    if (signal.aborted || authority.revoked.aborted) cancel();
    const assertAuthority = async () => {
      if (abort.signal.aborted) return denied();
      const current = await inspect();
      if (abort.signal.aborted || current.session !== authority.session || current.grantRef !== authority.grantRef ||
          current.catalogSnapshotId !== authority.catalogSnapshotId || current.expiresAt !== authority.expiresAt) return denied();
    };
    try {
      const receipt = await input.owner.prepareAndObserve(authority.session, prepared => {
        if (abort.signal.aborted || prepared.installationRef !== request.installationRef) return denied();
        const created = now(), duration = Math.min(5000, expiry - created);
        if (duration <= 0) return denied();
        return { schema: HELIX_ENVIRONMENT_PROBE_REQUEST_V1_SCHEMA,
          probe_request_id: request.requestId, capability_id: HELIX_SYSTEM_CLOCK_READ_CAPABILITY, capability_version: 1,
          catalog_snapshot_id: authority.catalogSnapshotId, arguments: { clock: "monotonic" },
          constraints: { read_only: true, side_effects_allowed: false, max_duration_ms: duration },
          created_at: new Date(created).toISOString(), deadline_at: new Date(created + duration).toISOString(),
          assistant_answer: false, raw_content_included: false };
      }, { signal: abort.signal, assertAuthority });
      await assertAuthority();
      return validatePrivateClockBrokerReceipt(request, receipt);
    } finally {
      clearTimeout(timer); signal.removeEventListener("abort", cancel); authority.revoked.removeEventListener("abort", cancel);
    }
  };
}

export function validatePrivateClockBrokerReceipt(request: PrivateClockBrokerRequest, value: unknown): ClockObservationReceipt {
  const fail = (): never => { throw Error("private_clock_broker_receipt_invalid"); };
  if (!value || typeof value !== "object" || Array.isArray(value)) return fail();
  const v = value as Record<string, unknown>;
  if (Object.keys(v).length !== 4 || typeof v.executionRef !== "string" ||
      !/^environment_execution:[a-f0-9-]{36}$/u.test(v.executionRef) ||
      !Number.isSafeInteger(v.epoch) || Number(v.epoch) < 0 || v.installationRef !== request.installationRef) return fail();
  const result = helixEnvironmentConnectorProbeResultSchema.safeParse(v.result);
  if (!result.success || result.data.probe_request_id !== request.requestId ||
      result.data.capability_id !== HELIX_SYSTEM_CLOCK_READ_CAPABILITY || result.data.capability_version !== 1 ||
      result.data.outcome !== "succeeded" || !Number.isSafeInteger(result.data.result.uptime_ms) ||
      Number(result.data.result.uptime_ms) < 0 ||
      Object.keys(result.data.result).some(key => key !== "uptime_ms" && key !== "result_summary") ||
      (result.data.result.result_summary !== undefined && result.data.result.result_summary !== result.data.summary)) return fail();
  return { executionRef: v.executionRef, epoch: Number(v.epoch), installationRef: request.installationRef, result: result.data };
}
