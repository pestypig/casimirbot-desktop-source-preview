import type { Rectangle } from "electron";
import { helixMessageCloudFrameSchema, type HelixMessageCloudFrame } from
  "../../../shared/helix-message-cloud";
import { helixCodexMirrorFrameSchema, type HelixCodexMirrorFrame } from
  "../../../shared/helix-codex-mirror-frame";
import { DESKTOP_MESSAGE_CLOUD_RENDER_CHANNEL } from "./channels";

export type MessageCloudWindow = {
  isDestroyed(): boolean;
  loadURL(url: string): Promise<void>;
  showInactive(): void;
  destroy(): void;
  setBounds(bounds: Rectangle): void;
  getBounds(): Rectangle;
  setAlwaysOnTop(flag: boolean, level?: "pop-up-menu"): void;
  setSkipTaskbar(skip: boolean): void;
  on(event: "closed" | "move", listener: () => void): void;
  webContents: {
    id: number;
    send(channel: string, payload: unknown): void;
    setWindowOpenHandler(handler: (details: { url: string }) => { action: "deny" }): void;
    on(event: "will-navigate", listener: (event: { preventDefault(): void }) => void): void;
  };
};

/** Keep only the live, multi-source activity cloud's renderer polls awake when
 * the desktop window is behind a game or minimized. Other cloud modes do not
 * need to prevent Electron's normal background timer throttling. */
export const shouldThrottleRendererForMessageCloud = (status: {
  visible: boolean; source: string | null;
}): boolean => !(status.visible && status.source === "session_activity");

// Cross-application blur comes from Windows Acrylic in the BrowserWindow.
// CSS backdrop-filter cannot blur other apps; an opaque tint hides Acrylic.
const DOCUMENT = `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><style>
html,body{margin:0;background:transparent;color:#eef8ff;font:13px system-ui,sans-serif;overflow:hidden}
*{box-sizing:border-box}#cloud{height:100vh;padding:13px;border-radius:25px;border:1px solid rgba(148,230,255,.33);background:linear-gradient(155deg,rgba(24,45,70,.31),rgba(8,14,32,.38));box-shadow:0 18px 55px rgba(0,0,0,.42),inset 0 1px rgba(255,255,255,.13)}
header{display:flex;align-items:center;gap:9px;min-height:32px;padding:0 3px 8px;-webkit-app-region:drag;user-select:none;cursor:grab}header:active{cursor:grabbing}.orb{height:18px;width:18px;border-radius:50%;background:radial-gradient(circle at 32% 29%,#f4fbff,#67daf1 45%,#6c8bfa 75%,#323977);box-shadow:0 0 19px rgba(101,223,255,.6)}#cloud[data-mode=session_activity] .orb{background:radial-gradient(circle at 31% 28%,#f8fbff 0%,#d6dde6 20%,#262c37 48%,#080b12 78%,#020307 100%);box-shadow:0 0 16px rgba(237,244,255,.32)}h1{font-size:13px;margin:0;letter-spacing:.015em}header small{margin-left:auto;color:#afd0df;font-size:10px}button{border:0;border-radius:9px;background:rgba(255,255,255,.09);color:#ecfaff;padding:4px 9px;cursor:pointer;-webkit-app-region:no-drag}button:hover{background:rgba(255,255,255,.2)}
header select{max-width:134px;margin-left:auto;border:1px solid rgba(148,230,255,.26);border-radius:8px;background:#172638;color:#eef8ff;padding:3px 5px;font:11px system-ui,sans-serif;-webkit-app-region:no-drag}header select[hidden]{display:none}
#hint{font-size:10px;color:#b1c8d7;margin:0 4px 9px}#turns{position:relative;display:flex;flex-direction:column;justify-content:flex-end;gap:9px;list-style:none;margin:0;padding:0;height:calc(100vh - 81px);overflow:hidden}.turn{flex-shrink:0;border:1px solid rgba(170,220,243,.2);border-radius:17px;padding:10px 12px;background:rgba(7,16,36,.69);box-shadow:inset 0 1px rgba(255,255,255,.06);transition:opacity .65s ease,transform .65s ease,filter .65s ease;animation:arrive .55s ease both}.turn.leaving{opacity:0;transform:translateY(-25px) scale(.96);filter:blur(8px);pointer-events:none}.label{display:flex;gap:7px;align-items:center;color:#9de9f7;font-size:10px;font-weight:700;letter-spacing:.02em}.label .state{margin-left:auto;color:#a7b6cf;font-weight:500}.prompt,.report{margin:6px 0 0;white-space:pre-wrap;overflow:hidden;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;line-clamp:3;overflow-wrap:anywhere;line-height:1.4}.report{color:#e0f8ef}.empty{color:#c2d7e6;padding:26px 12px;text-align:center;font-size:12px}@keyframes arrive{from{opacity:0;transform:translateY(23px);filter:blur(7px)}to{opacity:1;transform:translateY(0);filter:blur(0)}}@media(prefers-reduced-motion:reduce){.turn{animation:none;transition:none}}
#cloud[data-mode=codex_mirror] #turns{justify-content:flex-start;overflow-y:auto;scrollbar-width:thin;scrollbar-color:rgba(160,217,243,.4) transparent;padding-right:3px}
#cloud[data-mode=codex_mirror] .prompt,#cloud[data-mode=codex_mirror] .report{display:block;overflow:visible;-webkit-line-clamp:unset;line-clamp:unset}
#cloud[data-mode=codex_mirror] .assistant-label{margin-top:9px;padding-top:8px;border-top:1px solid rgba(170,220,243,.17)}
#cloud[data-mode=codex_mirror] .rich-message{white-space:normal} .rich-message>:first-child{margin-top:0}.rich-message>:last-child{margin-bottom:0}.rich-message p{margin:0 0 7px;line-height:1.45}.rich-message h3,.rich-message h4,.rich-message h5,.rich-message h6{font-size:13px;margin:10px 0 6px;color:#f1fbff}.rich-message ul,.rich-message ol{margin:4px 0 8px;padding-left:20px}.rich-message li{margin:3px 0}.rich-message li p{margin:0}.rich-message a{color:#8fe7ff;text-decoration:underline;text-underline-offset:2px}.rich-message code{background:rgba(6,17,36,.68);border-radius:4px;padding:1px 3px;font-size:.92em}.rich-message pre{white-space:pre-wrap;overflow-wrap:anywhere;background:rgba(5,13,27,.75);border-radius:8px;padding:8px}.rich-message pre code{background:none;padding:0}.rich-message blockquote{border-left:2px solid #66bed4;margin:5px 0;padding:2px 0 2px 9px}.rich-message hr{border:0;border-top:1px solid rgba(170,220,243,.2);margin:8px 0}.rich-message math{font-size:1.12em;max-width:100%;overflow-x:auto}
#cloud[data-mode=cloud_agent_dm] #turns{justify-content:flex-start;overflow-y:auto;scrollbar-width:thin;padding-right:3px}
#cloud[data-mode=cloud_agent_dm] .prompt,#cloud[data-mode=cloud_agent_dm] .report{display:block;overflow:visible;-webkit-line-clamp:unset;line-clamp:unset}
#cloud[data-mode=session_activity] #turns{justify-content:flex-start;overflow-y:auto;scrollbar-width:thin;padding-right:3px}
#cloud[data-mode=session_activity] .label .origin{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500;color:#c2d7e6}
#cloud[data-mode=session_activity] .label .state{flex-shrink:0}
#cloud[data-mode=session_activity] .prompt,#cloud[data-mode=session_activity] .report{display:block;overflow:visible;-webkit-line-clamp:unset;line-clamp:unset}
#cloud[data-mode=session_activity] .rich-message{white-space:normal}#cloud[data-mode=session_activity] .rich-message p{margin:0 0 7px;line-height:1.45}
</style></head><body><div id="cloud"><header><span class="orb" aria-hidden="true"></span><h1>Message Codex</h1><select id="lane-filter" aria-label="Activity source" hidden><option value="all">All</option></select><small>Drag to move</small><button id="close" type="button" aria-label="Close message cloud">×</button></header><p id="hint">Brief task reports · full details in Message Codex</p><ol id="turns" aria-live="polite"></ol></div></body></html>`;
const DOCUMENT_URL = `data:text/html;charset=utf-8,${encodeURIComponent(DOCUMENT)}`;

/** Local display only. Transcript sourcing remains in the trusted main process. */
export class MessageCloudController {
  private window: MessageCloudWindow | null = null;
  private loading: Promise<MessageCloudWindow> | null = null;
  private initialBounds: Rectangle | null = null;
  private moveEvents = 0;
  private generation = 0;
  private request = 0;
  private visible = false;
  private source: "session_activity" | "cloud_agent_dm" | "message_codex" | "codex_mirror" | null = null;
  private helixConversationId: string | null = null;

  constructor(private readonly dependencies: {
    createWindow(): MessageCloudWindow;
    initialBounds(): Rectangle;
    onVisibilityChange(visible: boolean): void;
    openExternal?(url: string): Promise<void>;
  }) {}

  isOverlaySender(senderId: number): boolean {
    return Boolean(this.window && !this.window.isDestroyed() &&
      this.window.webContents.id === senderId);
  }

  isVisible(): boolean {
    return this.visible && Boolean(this.window && !this.window.isDestroyed());
  }

  /** Display identity only; the renderer may resume an existing cloud without
   * receiving transcript content or treating this status as pairing authority. */
  status(): { visible: boolean;
    source: "session_activity" | "cloud_agent_dm" | "message_codex" | "codex_mirror" | null;
    helixConversationId: string | null } {
    return this.isVisible()
      ? { visible: true, source: this.source, helixConversationId: this.helixConversationId }
      : { visible: false, source: null, helixConversationId: null };
  }

  /** A native bounds receipt: event count alone cannot prove the cloud moved. */
  movementDiagnostic(): { initial: Rectangle; current: Rectangle;
    moveEvents: number; displaced: boolean } | null {
    const window = this.window;
    if (!window || window.isDestroyed() || !this.initialBounds) return null;
    const initial = { ...this.initialBounds };
    const current = { ...window.getBounds() };
    return { initial, current, moveEvents: this.moveEvents,
      displaced: current.x !== initial.x || current.y !== initial.y };
  }

  async show(candidate: unknown): Promise<boolean> {
    const report = helixMessageCloudFrameSchema.safeParse(candidate);
    const mirror = helixCodexMirrorFrameSchema.safeParse(candidate);
    if (!report.success && !mirror.success) return false;
    const frame: HelixMessageCloudFrame | HelixCodexMirrorFrame =
      mirror.success ? mirror.data : report.data as HelixMessageCloudFrame;
    const generation = this.generation;
    const request = ++this.request;
    let window: MessageCloudWindow;
    try { window = await this.ensureWindow(); }
    catch { if (generation === this.generation) this.stop(); return false; }
    if (generation !== this.generation || request !== this.request || window.isDestroyed()) return false;
    // On Windows, Electron's "floating" level reports non-topmost and can sit
    // behind the main app. The cloud is owner-dismissable and starts inside the
    // display work area, so use the first level that actually remains topmost.
    window.setAlwaysOnTop(true, "pop-up-menu");
    window.setSkipTaskbar(true);
    window.webContents.send(DESKTOP_MESSAGE_CLOUD_RENDER_CHANNEL, frame);
    this.source = mirror.success ? "codex_mirror" : report.success
      ? report.data.source ?? "message_codex" : null;
    this.helixConversationId = mirror.success
      ? mirror.data.helixConversationId ?? null
      : report.success ? report.data.helixConversationId : null;
    window.showInactive();
    if (!this.visible) {
      this.visible = true;
      this.dependencies.onVisibilityChange(true);
    }
    return true;
  }

  stop(): void {
    this.generation += 1;
    this.request += 1;
    const window = this.window;
    this.window = null;
    this.loading = null;
    this.initialBounds = null;
    this.moveEvents = 0;
    this.source = null;
    this.helixConversationId = null;
    if (window && !window.isDestroyed()) window.destroy();
    if (this.visible) {
      this.visible = false;
      this.dependencies.onVisibilityChange(false);
    }
  }

  private async ensureWindow(): Promise<MessageCloudWindow> {
    if (this.loading) return this.loading;
    if (this.window && !this.window.isDestroyed()) return this.window;
    const window = this.dependencies.createWindow();
    this.window = window;
    window.setBounds(this.dependencies.initialBounds());
    this.initialBounds = { ...window.getBounds() };
    this.moveEvents = 0;
    if (process.env.CASIMIR_MESSAGE_CLOUD_DRAG_DIAGNOSTICS === "1")
      console.info("[message-cloud] initial_bounds", JSON.stringify(this.movementDiagnostic()));
    window.on("move", () => {
      if (this.window !== window || window.isDestroyed()) return;
      this.moveEvents += 1;
      // Opt-in runtime receipt for a manual drag test; no chat content or
      // profile identifier is written to the host log.
      if (process.env.CASIMIR_MESSAGE_CLOUD_DRAG_DIAGNOSTICS === "1")
        console.info("[message-cloud] native_move", JSON.stringify(this.movementDiagnostic()));
    });
    window.webContents.setWindowOpenHandler(({ url }) => {
      try {
        const target = new URL(url);
        if ((target.protocol === "https:" || target.protocol === "http:") &&
          !target.username && !target.password)
          void this.dependencies.openExternal?.(target.href).catch(() => {});
      } catch { /* Reject malformed or non-web URLs. */ }
      return { action: "deny" };
    });
    window.webContents.on("will-navigate", event => event.preventDefault());
    window.on("closed", () => {
      if (this.window === window) {
        this.window = null;
        this.source = null;
        this.helixConversationId = null;
        if (this.visible) {
          this.visible = false;
          this.dependencies.onVisibilityChange(false);
        }
      }
    });
    const loading = window.loadURL(DOCUMENT_URL).then(() => window);
    this.loading = loading;
    try { return await loading; }
    finally { if (this.loading === loading) this.loading = null; }
  }
}
