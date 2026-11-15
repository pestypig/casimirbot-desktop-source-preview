export type PersonalMcpP1AvailabilityPhase =
  "ready" | "build_unavailable" | "codex_unavailable" | "website_unavailable";

export function resolvePersonalMcpP1LocalAvailability(input: Readonly<{
  packaged: boolean;
  deviceRegistrationEnabled: boolean;
  contextEnabled: boolean;
  issueEnabled: boolean;
  trustPinned: boolean;
  stdioPresent: boolean;
  codexInstalled: boolean;
}>): PersonalMcpP1AvailabilityPhase {
  if (!input.packaged || !input.deviceRegistrationEnabled ||
      !input.contextEnabled || !input.issueEnabled ||
      !input.trustPinned || !input.stdioPresent) return "build_unavailable";
  return input.codexInstalled ? "ready" : "codex_unavailable";
}
