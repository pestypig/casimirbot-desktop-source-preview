import type { Rectangle } from "electron";
import {
  helixEnvironmentMissionNativeHudFrameSchema,
  type HelixEnvironmentMissionNativeHudFrame,
  type HelixEnvironmentMissionNativeHudIdentity,
} from "../../../shared/helix-environment-mission-native-hud";
import { DESKTOP_ENVIRONMENT_MISSION_HUD_CLEAR_CHANNEL,
  DESKTOP_ENVIRONMENT_MISSION_HUD_RENDER_CHANNEL } from "./channels";

export type EnvironmentMissionHudWindow = {
  isDestroyed(): boolean;
  loadURL(url: string): Promise<void>;
  showInactive(): void;
  hide(): void;
  destroy(): void;
  setBounds(bounds: Rectangle): void;
  setAlwaysOnTop(flag: boolean, level?: "floating"): void;
  setFocusable(flag: boolean): void;
  setIgnoreMouseEvents(ignore: boolean, options?: { forward: boolean }): void;
  setSkipTaskbar(skip: boolean): void;
  webContents: {
    send(channel: string, payload?: unknown): void;
    setWindowOpenHandler(handler: () => { action: "deny" }): void;
    on(event: "will-navigate", listener: (event: { preventDefault(): void }) => void): void;
  };
};

export type VerifiedMinecraftWindow = {
  clientProcessId: number;
  foreground: boolean;
  bounds: Rectangle;
};

export type EnvironmentMissionHudDependencies = {
  createWindow(): EnvironmentMissionHudWindow;
  /** Supplied by native/owner verification, never by a renderer payload. */
  readCurrentIdentity(): HelixEnvironmentMissionNativeHudIdentity | null;
  /** Supplied by an OS-level Minecraft window attestor, not title matching. */
  readVerifiedMinecraftWindow(): VerifiedMinecraftWindow | null;
  now?: () => number;
};

const DOCUMENT = `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><style>
html,body{margin:0;background:transparent;color:#fff;font:13px system-ui,sans-serif;overflow:hidden}#hud{box-sizing:border-box;width:100%;height:100%;padding:11px 13px;border:1px solid rgba(160,210,230,.45);border-radius:12px;background:rgba(3,12,26,.82)}h1{font-size:13px;margin:0 0 7px}ol{margin:0;padding:0;list-style:none}li{margin:0 0 7px}small{color:#a8d9e9}p{margin:2px 0 0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}footer{color:#b6c2cd;font-size:10px;margin-top:8px}
</style></head><body><div id="hud"><h1>Minecraft mission</h1><small>Runtime: exact client and foreground verified. Game permission is separate.</small><p>Published mission activity</p><ol id="events"></ol><footer>Public receipts, not private reasoning or permission to act</footer></div></body></html>`;
const DOCUMENT_URL = `data:text/html;charset=utf-8,${encodeURIComponent(DOCUMENT)}`;
const WINDOW_MAX_AGE_MS = 3_000;
const EVENT_MAX_AGE_MS = 60_000;

const sameIdentity = (
  actual: HelixEnvironmentMissionNativeHudIdentity,
  expected: HelixEnvironmentMissionNativeHudIdentity,
) => actual.mission_id === expected.mission_id &&
  actual.mission_revision === expected.mission_revision &&
  actual.binding_epoch === expected.binding_epoch &&
  actual.producer_epoch_ref === expected.producer_epoch_ref &&
  actual.action_authority_ref === expected.action_authority_ref &&
  actual.client_process_id === expected.client_process_id &&
  actual.scope.profile_ref === expected.scope.profile_ref &&
  actual.scope.node_ref === expected.scope.node_ref &&
  actual.scope.run_id === expected.scope.run_id &&
  actual.scope.room_ref === expected.scope.room_ref &&
  actual.scope.environment_binding_ref === expected.scope.environment_binding_ref &&
  actual.scope.source_ref === expected.scope.source_ref &&
  actual.scope.world_ref === expected.scope.world_ref;

const hudBounds = (game: Rectangle): Rectangle | null => {
  if (![game.x, game.y, game.width, game.height].every(Number.isSafeInteger) ||
      game.width < 480 || game.height < 320) return null;
  return { x: game.x + 16, y: game.y + 16,
    width: Math.min(420, game.width - 32), height: Math.min(235, game.height - 32) };
};

/** Display boundary only. No polling, game input or task dispatch lives here. */
export class EnvironmentMissionHudController {
  private window: EnvironmentMissionHudWindow | null = null;
  private activeFrame: HelixEnvironmentMissionNativeHudFrame | null = null;
  private generation = 0;
  constructor(private readonly dependencies: EnvironmentMissionHudDependencies) {}

  async display(candidate: unknown): Promise<boolean> {
    const generation = this.generation;
    const parsed = helixEnvironmentMissionNativeHudFrameSchema.safeParse(candidate);
    if (!parsed.success || !this.canShow(parsed.data)) {
      this.stop(); return false;
    }
    const target = this.readTarget();
    const bounds = target ? hudBounds(target.bounds) : null;
    if (!bounds) { this.stop(); return false; }
    let window: EnvironmentMissionHudWindow;
    try { window = await this.ensureWindow(); }
    catch {
      if (generation === this.generation) this.stop();
      return false;
    }
    // An explicit Stop may arrive while the isolated renderer loads. The
    // owner/session can still be current, but that older Show must not revive
    // the window or render a stale frame after Stop.
    if (generation !== this.generation || window.isDestroyed()) return false;
    // Identity may revoke while an isolated renderer finishes loading.
    if (!this.canShow(parsed.data)) { this.stop(); return false; }
    const currentTarget = this.readTarget();
    const currentBounds = currentTarget ? hudBounds(currentTarget.bounds) : null;
    if (!currentBounds || currentTarget?.clientProcessId !== parsed.data.client_process_id ||
        !currentTarget.foreground) { this.stop(); return false; }
    window.setFocusable(false);
    window.setIgnoreMouseEvents(true, { forward: true });
    window.setSkipTaskbar(true);
    window.setAlwaysOnTop(true, "floating");
    window.setBounds(currentBounds);
    this.activeFrame = parsed.data;
    window.webContents.send(DESKTOP_ENVIRONMENT_MISSION_HUD_RENDER_CHANNEL,
      parsed.data.projections.filter(item => {
        const age = this.now() - Date.parse(item.observed_at);
        return age >= -5_000 && age <= EVENT_MAX_AGE_MS;
      }));
    window.showInactive();
    return true;
  }

  /** Called by the host monitor; foreground loss and stale activity hide fast. */
  tick(): boolean {
    if (!this.activeFrame || !this.canShow(this.activeFrame) ||
        !this.window || this.window.isDestroyed()) {
      this.stop(); return false;
    }
    const target = this.readTarget();
    const bounds = target ? hudBounds(target.bounds) : null;
    if (!bounds) { this.stop(); return false; }
    this.window.setBounds(bounds);
    return true;
  }

  stop(): void {
    this.generation += 1;
    if (this.window && !this.window.isDestroyed()) {
      this.window.webContents.send(DESKTOP_ENVIRONMENT_MISSION_HUD_CLEAR_CHANNEL);
      this.window.hide();
      this.window.destroy();
    }
    this.window = null;
    this.activeFrame = null;
  }

  private now(): number { return (this.dependencies.now ?? Date.now)(); }
  private readTarget(): VerifiedMinecraftWindow | null {
    try { return this.dependencies.readVerifiedMinecraftWindow(); }
    catch { return null; }
  }
  private canShow(frame: HelixEnvironmentMissionNativeHudFrame): boolean {
    try {
      const current = this.dependencies.readCurrentIdentity();
      const target = this.readTarget();
      const age = this.now() - Date.parse(frame.observed_at);
      return Boolean(current && sameIdentity(frame, current) && target?.foreground &&
        target.clientProcessId === frame.client_process_id && hudBounds(target.bounds) &&
        age >= -5_000 && age <= WINDOW_MAX_AGE_MS);
    } catch { return false; }
  }
  private async ensureWindow(): Promise<EnvironmentMissionHudWindow> {
    if (this.window && !this.window.isDestroyed()) return this.window;
    const window = this.dependencies.createWindow();
    this.window = window;
    window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    window.webContents.on("will-navigate", event => event.preventDefault());
    await window.loadURL(DOCUMENT_URL);
    return window;
  }
}
