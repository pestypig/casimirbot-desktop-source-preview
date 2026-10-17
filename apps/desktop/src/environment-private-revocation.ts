/** Observe the existing client account-boundary signal without reading its
 * untrusted payload. This bridge can only request Stop, never provide identity. */
export function installPrivateEnvironmentRevocation(
  target: Pick<Window, "addEventListener" | "removeEventListener">,
  invalidate: () => Promise<unknown>,
): () => void {
  const changed = () => { void invalidate().catch(() => {}); };
  target.addEventListener("helix-account-capability-policy-changed", changed);
  return () => target.removeEventListener("helix-account-capability-policy-changed", changed);
}
