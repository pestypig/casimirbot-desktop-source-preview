import { parseActiveDesktopAccount } from "./active-account-session";

export type PersonalMcpRegistrationAccount = Readonly<{
  profileId: string; sessionId: string; auth0Subject: string;
}>;

export function parsePersonalMcpRegistrationAccount(
  payload: unknown, nowMs = Date.now(),
): PersonalMcpRegistrationAccount | null {
  const active = parseActiveDesktopAccount(payload);
  if (!active || active.accountType !== "user" ||
      !payload || typeof payload !== "object" || Array.isArray(payload)) return null;
  const session = (payload as { session?: unknown }).session;
  if (!session || typeof session !== "object" || Array.isArray(session)) return null;
  const data = session as { profile?: unknown; expires_at?: unknown };
  if (!data.profile || typeof data.profile !== "object" ||
      Array.isArray(data.profile)) return null;
  const profile = data.profile as Record<string, unknown>;
  if (profile.auth_mode !== "web_auth" ||
      profile.provider !== "external_oauth" ||
      typeof profile.provider_subject !== "string" ||
      profile.provider_subject.length < 1 ||
      profile.provider_subject.length > 256 ||
      /[\x00-\x1f\x7f]/u.test(profile.provider_subject) ||
      typeof profile.email_verified_at !== "string" ||
      !Number.isFinite(Date.parse(profile.email_verified_at)) ||
      typeof data.expires_at !== "string" ||
      !Number.isFinite(Date.parse(data.expires_at)) ||
      Date.parse(data.expires_at) <= nowMs) return null;
  return Object.freeze({ profileId: active.profileId,
    sessionId: active.sessionId,
    auth0Subject: profile.provider_subject });
}
