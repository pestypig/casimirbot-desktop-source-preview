import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { packageHash } from "./environment-package-archive";
import { EnvironmentClockError } from "./environment-clock-supervisor";
import type { EnvironmentPackageInstallation, EnvironmentPackageOwner } from "./environment-package-installation";
import { HELIX_SYSTEM_CLOCK_READ_CAPABILITY, helixEnvironmentConnectorProbeRequestSchema,
  helixEnvironmentConnectorProbeResultSchema, type HelixEnvironmentConnectorProbeRequest,
  type HelixEnvironmentConnectorProbeResult } from "../../../shared/helix-environment-connector";

const fail = (code: string): never => { throw new EnvironmentClockError(code); };
const hashSchema = z.string().regex(/^[a-f0-9]{64}$/);
const bindingSchema = z.object({ ownerRef: hashSchema, packageId: z.literal("com.casimirbot.system.clock"),
  version: z.string().min(1).max(80), artifactSha256: hashSchema, policyRevision: z.string().min(1).max(512),
  installationRef: z.string().regex(/^environment_installation:[a-f0-9-]{36}$/),
  requestId: z.string().min(1).max(320), requestSha256: hashSchema }).strict();
const executionRefSchema = z.string().regex(/^environment_execution:[a-f0-9-]{36}$/);
const claimSchema = z.object({ schema: z.literal("casimirbot.clock_observation_claim.v1"), binding: bindingSchema,
  executionRef: executionRefSchema, epoch: z.number().int().nonnegative() }).strict();
const receiptSchema = z.object({ executionRef: executionRefSchema, epoch: z.number().int().nonnegative(),
  installationRef: bindingSchema.shape.installationRef, result: helixEnvironmentConnectorProbeResultSchema }).strict();
const resultSchema = z.object({ schema: z.literal("casimirbot.clock_observation_result.v1"), claimSha256: hashSchema,
  receipt: receiptSchema, receiptSha256: hashSchema }).strict();

export type ClockObservationReceipt = z.infer<typeof receiptSchema>;
export type ClockObservationContext = { owner: EnvironmentPackageOwner; installation: EnvironmentPackageInstallation;
  request: HelixEnvironmentConnectorProbeRequest };
export type ClockObservationHistory = { state: "absent" | "uncertain"; fresh: false } |
  { state: "accepted"; fresh: false; receipt: ClockObservationReceipt };
export type ClockObservationDiscovery = { state: "empty"; fresh: false; legacyRecords: number } |
  { state: "latest"; fresh: false; legacyRecords: number; request: HelixEnvironmentConnectorProbeRequest; history: ClockObservationHistory };
export type ClockObservationTicket = Readonly<{ id: symbol }>;
type Claim = z.infer<typeof claimSchema>;
const encode = (value: unknown) => JSON.stringify(value) + "\n";

const plain = (target: string, directory: boolean): void => {
  if (!path.isAbsolute(target) || path.resolve(target) !== target) fail("clock_journal_path_invalid");
  const stat = fs.lstatSync(target);
  if (stat.isSymbolicLink() || (directory ? !stat.isDirectory() : !stat.isFile() || stat.nlink !== 1))
    fail("clock_journal_path_invalid");
  for (let parent = path.dirname(target);; parent = path.dirname(parent)) {
    const stat = fs.lstatSync(parent);
    if (stat.isSymbolicLink() || !stat.isDirectory()) fail("clock_journal_path_invalid");
    if (path.dirname(parent) === parent) break;
  }
};
const read = (file: string, limit: number): string => {
  plain(file, false);
  const fd = fs.openSync(file, "r");
  try {
    const stat = fs.fstatSync(fd);
    if (!stat.isFile() || stat.nlink !== 1 || stat.size < 1 || stat.size > limit) fail("clock_journal_record_invalid");
    // Allocate a fixed upper bound; growth during the read cannot grow memory.
    const bytes = Buffer.alloc(limit + 1); let total = 0, count: number;
    while (total < bytes.length && (count = fs.readSync(fd, bytes, total, bytes.length - total, null))) total += count;
    if (total !== stat.size || total > limit) fail("clock_journal_record_invalid");
    return bytes.subarray(0, total).toString("utf8");
  } finally { fs.closeSync(fd); }
};
const write = (file: string, value: string, limit: number) => {
  if (Buffer.byteLength(value) > limit) fail("clock_journal_record_invalid");
  const fd = fs.openSync(file, "wx", 0o600);
  try { fs.writeFileSync(fd, value); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
};
const checkedResult = (result: HelixEnvironmentConnectorProbeResult, requestId: string) => {
  if (result.probe_request_id !== requestId || result.capability_id !== HELIX_SYSTEM_CLOCK_READ_CAPABILITY ||
      result.capability_version !== 1 || result.outcome !== "succeeded" ||
      !Number.isSafeInteger(result.result.uptime_ms) || Number(result.result.uptime_ms) < 0) fail("clock_journal_result_invalid");
};

/** Native single-writer history, never an execution grant or replay mechanism.
 * Claims survive process crashes; uncertain requests need a NEW explicit request.
 * Records are integrity checked but not signed against a hostile OS account. */
export class EnvironmentClockObservationJournal {
  private readonly tickets = new WeakMap<ClockObservationTicket, { root: string; claim: Claim; bytes: string }>();
  constructor(private readonly userDataPath: string) {}

  private identity(context: Omit<ClockObservationContext, "request">) {
    const { owner, installation } = context;
    if (!owner.profileId || owner.profileId.length > 320 || !owner.deviceId || owner.deviceId.length > 160 ||
        installation.profileId !== owner.profileId || installation.deviceId !== owner.deviceId) fail("clock_journal_context_invalid");
    return bindingSchema.omit({ requestId: true, requestSha256: true }).parse({
      ownerRef: packageHash(JSON.stringify([owner.profileId, owner.deviceId])),
      packageId: installation.packageId, version: installation.version, artifactSha256: installation.artifactSha256,
      policyRevision: installation.policyRevision, installationRef: installation.installationRef });
  }
  private binding(context: ClockObservationContext): z.infer<typeof bindingSchema> {
    const request = helixEnvironmentConnectorProbeRequestSchema.parse(context.request);
    if (request.capability_id !== HELIX_SYSTEM_CLOCK_READ_CAPABILITY || request.capability_version !== 1 ||
        request.arguments.clock !== "monotonic" || Object.keys(request.arguments).length !== 1 ||
        request.constraints.max_duration_ms > 5000 || Date.parse(request.created_at) > Date.parse(request.deadline_at) ||
        Buffer.byteLength(encode(request)) > 65536) fail("clock_journal_context_invalid");
    return bindingSchema.parse({ ...this.identity(context),
      requestId: request.probe_request_id, requestSha256: packageHash(encode(request)) });
  }
  private parent(binding: Pick<z.infer<typeof bindingSchema>, "ownerRef" | "packageId">, create: boolean): string | null {
    plain(this.userDataPath, true);
    let current = this.userDataPath;
    for (const name of ["clock-observations", "v1", packageHash(JSON.stringify([binding.ownerRef, binding.packageId]))]) {
      current = path.join(current, name);
      if (!fs.existsSync(current)) {
        if (!create) return null;
        try { fs.mkdirSync(current); } catch (error: any) { if (error.code !== "EEXIST") throw error; }
      }
      plain(current, true);
    }
    return current;
  }
  private inspect(root: string, binding: z.infer<typeof bindingSchema>): ClockObservationHistory {
    plain(root, true);
    const names = fs.readdirSync(root);
    if (names.some(name => !["claim.json", "request.json", "accepted.pending", "accepted.json"].includes(name))) fail("clock_journal_record_invalid");
    for (const name of names) plain(path.join(root, name), false);
    if (!names.includes("claim.json")) {
      if (names.length) fail("clock_journal_record_invalid");
      return { state: "uncertain", fresh: false };
    }
    const bytes = read(path.join(root, "claim.json"), 8192), claim = claimSchema.parse(JSON.parse(bytes));
    if (JSON.stringify(claim.binding) !== JSON.stringify(binding)) fail("clock_request_conflict");
    if (names.includes("request.json") && packageHash(read(path.join(root, "request.json"), 65536)) !== binding.requestSha256)
      fail("clock_journal_record_invalid");
    if (!names.includes("accepted.json")) return { state: "uncertain", fresh: false };
    const accepted = resultSchema.parse(JSON.parse(read(path.join(root, "accepted.json"), 80 * 1024)));
    if (accepted.claimSha256 !== packageHash(bytes) || accepted.receiptSha256 !== packageHash(encode(accepted.receipt)) ||
        accepted.receipt.executionRef !== claim.executionRef || accepted.receipt.epoch !== claim.epoch ||
        accepted.receipt.installationRef !== binding.installationRef) fail("clock_journal_record_invalid");
    checkedResult(accepted.receipt.result, binding.requestId);
    return { state: "accepted", fresh: false, receipt: accepted.receipt };
  }
  private safely<T>(operation: () => T): T {
    try { return operation(); }
    catch (error) { if (error instanceof EnvironmentClockError) throw error; return fail("clock_journal_unavailable"); }
  }
  lookup(context: ClockObservationContext): ClockObservationHistory {
    return this.safely(() => {
      const binding = this.binding(context), parent = this.parent(binding, false);
      const root = parent && path.join(parent, packageHash(binding.requestId));
      return root && fs.existsSync(root) ? this.inspect(root, binding) : { state: "absent", fresh: false };
    });
  }
  /** Native discovery only. Callers must authorize the returned request before
   * disclosing it. This never creates a claim or grants execution authority. */
  latestRequest(context: Omit<ClockObservationContext, "request">): { request: HelixEnvironmentConnectorProbeRequest | null; legacyRecords: number } {
    return this.safely(() => {
      const identity = this.identity(context), parent = this.parent(identity, false);
      let request: HelixEnvironmentConnectorProbeRequest | null = null, legacyRecords = 0, count = 0;
      if (!parent) return { request, legacyRecords };
      const directory = fs.opendirSync(parent);
      try {
        for (let entry = directory.readSync(); entry; entry = directory.readSync()) {
          if (++count > 1024) fail("clock_journal_capacity_reached");
          if (!/^[a-f0-9]{64}$/.test(entry.name)) fail("clock_journal_record_invalid");
          const root = path.join(parent, entry.name); plain(root, true);
          if (!fs.existsSync(path.join(root, "claim.json"))) { legacyRecords++; continue; }
          const claim = claimSchema.parse(JSON.parse(read(path.join(root, "claim.json"), 8192)));
          if (entry.name !== packageHash(claim.binding.requestId) || claim.binding.ownerRef !== identity.ownerRef ||
              claim.binding.packageId !== identity.packageId) fail("clock_journal_record_invalid");
          if (Object.entries(identity).some(([key, value]) => claim.binding[key as keyof typeof identity] !== value)) continue;
          const file = path.join(root, "request.json");
          if (!fs.existsSync(file)) { legacyRecords++; continue; }
          const candidate = helixEnvironmentConnectorProbeRequestSchema.parse(JSON.parse(read(file, 65536)));
          const binding = this.binding({ ...context, request: candidate });
          // Validate every in-scope discoverable record, not just the winner.
          this.inspect(root, binding);
          if (!request || Date.parse(candidate.created_at) > Date.parse(request.created_at) ||
              (Date.parse(candidate.created_at) === Date.parse(request.created_at) && candidate.probe_request_id > request.probe_request_id)) request = candidate;
        }
      } finally { directory.closeSync(); }
      return { request, legacyRecords };
    });
  }
  begin(context: ClockObservationContext, executionRef: string, epoch: number): ClockObservationTicket {
    return this.safely(() => {
      const binding = this.binding(context), parent = this.parent(binding, true)!;
      const root = path.join(parent, packageHash(binding.requestId));
      const claim = claimSchema.parse({ schema: "casimirbot.clock_observation_claim.v1", binding, executionRef, epoch });
      if (fs.existsSync(root)) {
        const previous = this.inspect(root, binding);
        return fail(previous.state === "accepted" ? "clock_request_already_recorded" : "clock_request_uncertain");
      }
      // Never prune request identity to make room: that would allow replay.
      if (fs.readdirSync(parent).length >= 1024) fail("clock_journal_capacity_reached");
      try { fs.mkdirSync(root); }
      catch (error: any) { if (error.code === "EEXIST") return fail("clock_request_uncertain"); throw error; }
      const bytes = encode(claim); write(path.join(root, "claim.json"), bytes, 8192);
      write(path.join(root, "request.json"), encode(helixEnvironmentConnectorProbeRequestSchema.parse(context.request)), 65536);
      const ticket = Object.freeze({ id: Symbol("clock_observation_claim") });
      this.tickets.set(ticket, { root, claim, bytes }); return ticket;
    });
  }
  commit(ticket: ClockObservationTicket, result: HelixEnvironmentConnectorProbeResult): ClockObservationReceipt {
    try {
      return this.safely(() => {
        const held = this.tickets.get(ticket); if (!held) return fail("clock_journal_ticket_invalid");
        plain(held.root, true);
        if (read(path.join(held.root, "claim.json"), 8192) !== held.bytes) fail("clock_journal_record_invalid");
        const receipt = receiptSchema.parse({ executionRef: held.claim.executionRef, epoch: held.claim.epoch,
          installationRef: held.claim.binding.installationRef, result });
        checkedResult(receipt.result, held.claim.binding.requestId);
        const pending = path.join(held.root, "accepted.pending"), target = path.join(held.root, "accepted.json");
        if (fs.existsSync(target)) fail("clock_journal_record_invalid");
        write(pending, encode({ schema: "casimirbot.clock_observation_result.v1", claimSha256: packageHash(held.bytes),
          receipt, receiptSha256: packageHash(encode(receipt)) }), 80 * 1024);
        fs.renameSync(pending, target);
        return receipt;
      });
    } finally { this.tickets.delete(ticket); }
  }
  abandon(ticket: ClockObservationTicket): void { this.tickets.delete(ticket); }
}
