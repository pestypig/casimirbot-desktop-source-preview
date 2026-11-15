/** Presentation-only callback routing for a URL already admitted by the native Auth0 URL guard. */
export const desktopAuth0AuthorizationPurpose = (
  authorizationUrl: string,
): "account_link" | "shared_live_rooms" | null => {
  try {
    const scope = new URL(authorizationUrl).searchParams.get("scope");
    if (!scope) return null;
    const names = new Set(scope.split(/\s+/u));
    return names.has("helix.rooms.read") || names.has("helix.rooms.manage")
      ? "shared_live_rooms" : "account_link";
  } catch { return null; }
};

export const desktopAuth0CompletionPurpose = (
  body: unknown,
  launchedPurpose: "account_link" | "shared_live_rooms" | null | undefined,
): "account_link" | "shared_live_rooms" | undefined => {
  const purpose = body && typeof body === "object" && !Array.isArray(body)
    ? (body as Record<string, unknown>).authorization_purpose : null;
  return purpose === "account_link" || purpose === "shared_live_rooms"
    ? purpose : launchedPurpose ?? undefined;
};
