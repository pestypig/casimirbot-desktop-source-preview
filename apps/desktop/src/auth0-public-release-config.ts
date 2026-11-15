const publicAuth0Keys = [
  "HELIX_AGENT_OAUTH_ISSUER",
  "HELIX_AGENT_OAUTH_AUDIENCE",
  "HELIX_AGENT_OAUTH_JWKS_URL",
  "HELIX_AGENT_OAUTH_PROVIDER",
  "HELIX_AGENT_OAUTH_ALGORITHMS",
  "HELIX_AGENT_OAUTH_TENANT_CLAIM",
  "HELIX_AGENT_OAUTH_NATIVE_CLIENT_ID",
  "HELIX_AGENT_OAUTH_LINK_SCOPE",
  "HELIX_AUTH0_P1_CLIENT_ID",
  "HELIX_FRIENDS_PARTIES_COORDINATION_ORIGIN",
  "HELIX_SHARED_LIVE_ROOM_AUTHORITY_ORIGIN",
] as const;

// Public Native-client identifiers, not an OAuth secret or an account grant.
// A tenant/client rotation requires a new signed desktop release.
export const PUBLIC_DESKTOP_AUTH0_PROFILE = Object.freeze({
  HELIX_AGENT_OAUTH_ISSUER: "https://dev-pfgv4lwpqy3soxoy.us.auth0.com/",
  HELIX_AGENT_OAUTH_AUDIENCE: "https://casimirbot.com/mcp",
  HELIX_AGENT_OAUTH_JWKS_URL:
    "https://dev-pfgv4lwpqy3soxoy.us.auth0.com/.well-known/jwks.json",
  HELIX_AGENT_OAUTH_PROVIDER: "auth0",
  HELIX_AGENT_OAUTH_ALGORITHMS: "RS256",
  HELIX_AGENT_OAUTH_TENANT_CLAIM: "https://casimirbot.com/tenant_id",
  HELIX_AGENT_OAUTH_NATIVE_CLIENT_ID: "fN6cvAYs1yT2RNnVWjFLOKlZT8QMkmGs",
  HELIX_AGENT_OAUTH_LINK_SCOPE: "openid profile helix.friends_parties",
  HELIX_FRIENDS_PARTIES_COORDINATION_ORIGIN: "https://casimirbot.com",
  HELIX_SHARED_LIVE_ROOM_AUTHORITY_ORIGIN: "https://casimirbot.com",
  HELIX_AUTH0_P1_CLIENT_ID: "ua3zwDjTS1Igwe3ju1vKHpK6AQASP74j",
});

/** A broker destination is configuration, never an account authorization. */
export function resolveDesktopFriendsCoordinationOrigin(environment: NodeJS.ProcessEnv): string {
  const configured = environment.HELIX_FRIENDS_PARTIES_COORDINATION_ORIGIN?.trim();
  return configured || PUBLIC_DESKTOP_AUTH0_PROFILE.HELIX_FRIENDS_PARTIES_COORDINATION_ORIGIN;
}

export function resolveDesktopAuth0RuntimeEnvironment(input: Readonly<{
  releaseBuild: boolean;
  processEnv: NodeJS.ProcessEnv;
}>): NodeJS.ProcessEnv {
  if (!input.releaseBuild) {
    // Ordinary private previews also need a working account connection without
    // a special launcher. Preserve an explicit developer tenant as one unit;
    // never combine its partial verifier configuration with the public tenant.
    const customTenant = ["HELIX_AGENT_OAUTH_ISSUER", "HELIX_AGENT_OAUTH_AUDIENCE",
      "HELIX_AGENT_OAUTH_JWKS_URL", "HELIX_AGENT_OAUTH_NATIVE_CLIENT_ID"]
      .some((key) => Boolean(input.processEnv[key]?.trim()));
    return customTenant ? input.processEnv : {
      ...input.processEnv, ...PUBLIC_DESKTOP_AUTH0_PROFILE,
      HELIX_SHARED_LIVE_ROOM_AUTHORITY_ORIGIN:
        input.processEnv.HELIX_SHARED_LIVE_ROOM_AUTHORITY_ORIGIN ??
        PUBLIC_DESKTOP_AUTH0_PROFILE.HELIX_SHARED_LIVE_ROOM_AUTHORITY_ORIGIN,
    };
  }
  const environment = { ...input.processEnv };
  for (const key of publicAuth0Keys) delete environment[key];
  return { ...environment, ...PUBLIC_DESKTOP_AUTH0_PROFILE };
}
