import { helixEnvironmentMissionActivityProjectionSchema } from
  "../../../shared/helix-environment-mission-activity-projection";

/** Pure DOM boundary shared with the isolated preload's rendering tests. */
export function renderMissionHudEvents(list: HTMLOListElement, value: unknown): boolean {
  if (!Array.isArray(value) || value.length > 3) return false;
  const parsed = value.map(item => helixEnvironmentMissionActivityProjectionSchema.safeParse(item));
  if (parsed.some(item => !item.success || item.data.surface !== "overlay")) return false;
  list.replaceChildren();
  for (const item of parsed) {
    if (!item.success) continue;
    const entry = list.ownerDocument.createElement("li");
    const label = list.ownerDocument.createElement("small");
    const summary = list.ownerDocument.createElement("p");
    label.textContent = `${item.data.label} · ${item.data.outcome}`;
    summary.textContent = item.data.summary;
    entry.append(label, summary);
    list.append(entry);
  }
  return true;
}
