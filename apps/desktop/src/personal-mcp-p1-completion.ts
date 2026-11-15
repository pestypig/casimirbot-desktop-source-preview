import type { PersonalMcpRegistrationAccount } from
  "./personal-mcp-device-registration-account";

export type PersonalMcpP1Completion = Readonly<{
  profileId: string; auth0Subject: string;
  phase: "configured" | "approval_failed";
  stage?: string; at: number;
}>;

export function personalMcpP1CompletionForAccount(
  last: PersonalMcpP1Completion | null,
  account: PersonalMcpRegistrationAccount | null,
  now = Date.now(),
): Pick<PersonalMcpP1Completion, "phase" | "stage"> | null {
  if (!last || !account || last.profileId !== account.profileId ||
      last.auth0Subject !== account.auth0Subject ||
      now < last.at || now - last.at > 15 * 60_000) return null;
  return { phase: last.phase, stage: last.stage };
}
