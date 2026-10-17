/** Keep an owner-approved cloud visible while the desktop shell changes panels.
 * Other main-frame navigations still end the preview. */
export const shouldKeepMessageCloudOnNavigation = (value: string, origin: string): boolean => {
  try {
    const destination = new URL(value);
    return destination.origin === origin && destination.pathname === "/desktop";
  } catch {
    return false;
  }
};
