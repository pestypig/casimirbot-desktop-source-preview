import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { DesktopMcpTunnelScope, DesktopMcpTunnelStatus } from "../../../shared/desktop-mcp-tunnel";

export function setupContractTunnelResumeStep(state: Readonly<{
  configured: boolean;
  status: DesktopMcpTunnelStatus;
  processRunning: boolean;
  ready: boolean;
  scope: DesktopMcpTunnelScope;
}>, boundToAccountSession: boolean):
  "complete" | "start_read_only" | "start_full" | "wait" {
  if (!state.configured) return "wait";
  if (state.ready && state.scope === "full_helix_agent")
    return boundToAccountSession ? "complete" : "wait";
  if (state.ready && state.scope === "local_supervisor_coordination_and_device_check")
    return boundToAccountSession ? "start_full" : "wait";
  return !state.processRunning && state.status === "stopped"
    ? "start_read_only" : "wait";
}

const name = "setup-contract-auto-resume-stop.json";
const marker = (userDataPath: string) => path.join(userDataPath, "state", name);

// This marker can only deny automatic continuation. A missing file is not a
// grant; all live account, package, developer, and tunnel checks still apply.
export function readSetupContractAutoResumeStopAt(userDataPath: string): number {
  const file = marker(userDataPath);
  if (!fs.existsSync(file)) return 0;
  try {
    const stat = fs.lstatSync(file);
    if (!stat.isFile() || stat.nlink !== 1 || stat.size > 1024) return Number.MAX_SAFE_INTEGER;
    const value = JSON.parse(fs.readFileSync(file, "utf8"));
    return value?.schema === "helix.setup_contract_auto_resume_stop.v1" &&
      Number.isSafeInteger(value.stoppedAtMs) && value.stoppedAtMs > 0
      ? value.stoppedAtMs : Number.MAX_SAFE_INTEGER;
  } catch { return Number.MAX_SAFE_INTEGER; }
}

export function stopSetupContractAutoResume(userDataPath: string, nowMs = Date.now()): void {
  if (!Number.isSafeInteger(nowMs) || nowMs <= 0) throw Error("setup_contract_stop_time_invalid");
  const file = marker(userDataPath);
  const parent = path.dirname(file);
  fs.mkdirSync(parent, { recursive: true });
  if (fs.lstatSync(parent).isSymbolicLink() ||
      (fs.existsSync(file) && fs.lstatSync(file).isSymbolicLink()))
    throw Error("setup_contract_stop_path_invalid");
  const next = Math.max(nowMs, readSetupContractAutoResumeStopAt(userDataPath));
  const temp = path.join(parent, `setup-contract-stop-${randomUUID()}.tmp`);
  fs.writeFileSync(temp, JSON.stringify({
    schema: "helix.setup_contract_auto_resume_stop.v1", stoppedAtMs: next,
  }), { flag: "wx", mode: 0o600 });
  try { fs.renameSync(temp, file); }
  catch (error) { try { fs.unlinkSync(temp); } catch { /* preserve error */ } throw error; }
}

export function eligibleFullHarnessContinuation(value: unknown, input: {
  profileRef: string; deviceRef: string; stopAtMs: number; nowMs: number;
}): boolean {
  if (!value || typeof value !== "object") return false;
  const row = value as Record<string, unknown>;
  const approval = row.approval && typeof row.approval === "object"
    ? row.approval as Record<string, unknown> : null;
  return row.status === "approved" && row.profile_ref === input.profileRef &&
    row.installation_ref === input.deviceRef &&
    Array.isArray(row.scopes) && row.scopes.some(scope =>
      scope && typeof scope === "object" &&
      (scope as Record<string, unknown>).branch === "full_harness") &&
    Number.isSafeInteger(row.requested_lease_seconds) &&
    (row.requested_lease_seconds as number) <= 86_400 &&
    typeof row.review_revision === "string" &&
    /^[a-f0-9]{64}$/u.test(row.review_revision) &&
    approval?.autoResumeFullHarness === true &&
    approval?.reviewedRevision === row.review_revision &&
    typeof approval.receiptRef === "string" &&
    /^setup_contract_approval:[0-9a-f-]{36}$/u.test(approval.receiptRef) &&
    Number.isSafeInteger(approval.approvedAtMs) &&
    Number.isSafeInteger(approval.expiresAtMs) &&
    (approval.approvedAtMs as number) > input.stopAtMs &&
    (approval.approvedAtMs as number) <= input.nowMs &&
    (approval.expiresAtMs as number) > input.nowMs &&
    (approval.expiresAtMs as number) ===
      (approval.approvedAtMs as number) + (row.requested_lease_seconds as number) * 1_000;
}
