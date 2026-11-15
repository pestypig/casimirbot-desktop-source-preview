import { mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import path from "node:path";

export type SetupContractResponsesGrantClaim = Readonly<{
  rollbackIfUnissued: () => boolean;
}>;

/** One issuance per reviewed request, including across EXE restarts. The
 * per-process budget is not restored after a restart, so a second issuance
 * would silently give the request another cost ceiling. */
export function claimSetupContractResponsesGrant(userDataPath: string,
  requestId: string): SetupContractResponsesGrantClaim | null {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu
    .test(requestId)) return null;
  try {
    const directory = path.join(userDataPath, "state", "setup-contract-responses-grants");
    mkdirSync(directory, { recursive: true });
    const file = path.join(directory, `${requestId.toLowerCase()}.json`);
    const claimId = randomUUID();
    const contents = JSON.stringify({ schema: "casimir.setup_contract_responses_issued.v1",
      request_id: requestId.toLowerCase(), issued_at: new Date().toISOString(),
      claim_id: claimId });
    writeFileSync(file, contents,
      { flag: "wx", mode: 0o600 });
    return Object.freeze({ rollbackIfUnissued: () => {
      // Only the attempt that created this marker can undo it, and only
      // before a native session was issued. A crash keeps the marker closed.
      try {
        if (readFileSync(file, "utf8") !== contents) return false;
        unlinkSync(file);
        return true;
      } catch { return false; }
    } });
  } catch { return null; }
}
