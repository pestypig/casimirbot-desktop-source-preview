import path from "node:path";
import { musicStudioCommandSchema } from "../../../../shared/local-music/studio";
import { LocalMusicService, type MusicIdentity } from "./service";
import type { MusicRuntime } from "./runtime";

type WindowLike = { webContents: { session: unknown; mainFrame: unknown; getURL(): string };
  isDestroyed(): boolean };
export function createMusicDesktop(ports: {
  userData: string; workerPath: string; deviceId: string; installationId: string;
  window: () => WindowLike | null; trustedUrl: (url: string) => boolean;
  identity: () => Promise<MusicIdentity>; checkBinding: (id: string, epoch: number) => Promise<boolean>;
  select: (kind: "runtime" | "storage" | "ffmpeg" | "audio" | "export" | "separator_python" | "separator_weights") => Promise<string | null>;
  approve: (message: string) => Promise<boolean>;
}) {
  const service = new LocalMusicService(ports);
  const valid = (event: any) => { const w = ports.window(); return w && !w.isDestroyed() &&
    event.sender === w.webContents && event.senderFrame === w.webContents.mainFrame &&
    ports.trustedUrl(w.webContents.getURL()); };
  const handle = async (event: any, raw: unknown) => {
    if (!valid(event)) return { ok: false, error: "invalid_sender" };
    try {
      const command = musicStudioCommandSchema.parse(raw), who = await ports.identity();
      const stillCurrent = async () => { const current = await ports.identity();
        if (!valid(event) || current.profileId !== who.profileId || current.sessionId !== who.sessionId)
          throw Error("account_mismatch"); };
      let result: unknown;
      if (command.type === "state") result = await service.state();
      if (command.type === "configure") {
        const root = await ports.select("runtime"); if (!root) return { ok: false, error: "cancelled" };
        const ffmpeg = await ports.select("ffmpeg"); if (!ffmpeg) return { ok: false, error: "cancelled" };
        const storage = await ports.select("storage"); if (!storage) return { ok: false, error: "cancelled" };
        await stillCurrent();
        const relative = path.relative(path.resolve(root), path.resolve(storage));
        if (!relative || (!relative.startsWith(".."+path.sep) && relative !== ".." && !path.isAbsolute(relative)))
          throw Error("storage_must_be_outside_runtime");
        const config: MusicRuntime = { root, ace_root: path.join(root, "ACE-Step-1.5"),
          python: path.join(root, "ACE-Step-1.5", ".venv", "Scripts", "python.exe"),
          ffmpeg, storage: path.join(storage, "CasimirBot-Music") };
        // The storage directory is separate from the selected read-only installation.
        const { mkdir } = await import("node:fs/promises"); await mkdir(config.storage, { recursive: true });
        result = await service.configure(config);
      }
      if (command.type === "new_project") result = await service.newProject(command.name);
      if (command.type === "open_project") result = await service.openProject(command.project_id);
      if (command.type === "configure_separator") {
        const python = await ports.select("separator_python"), repo = await ports.select("separator_weights");
        if (!python || !repo) return { ok: false, error: "cancelled" };
        await stillCurrent();
        if (!await ports.approve("Use the selected local Demucs Python environment and weights for offline stem separation? No packages or models will be downloaded."))
          return { ok: false, error: "cancelled" };
        await stillCurrent(); result = await service.configureSeparator(python, repo);
      }
      if (command.type === "import") {
        const source = await ports.select("audio"); if (!source) return { ok: false, error: "cancelled" };
        await stillCurrent(); result = await service.importFile(source, command.role);
      }
      if (command.type === "import_bytes") result = await service.importBytes(command.name, command.base64, command.role);
      if (command.type === "grant") {
        const state = await service.state();
        const message = `Allow local audio work for ${state.projectName}?\n\n`+
          `Selected inputs: ${state.assets.length}. ACE-Step Base; 30 seconds per clip; `+
          `10 generation attempts; up to 100 total processing/mix operations; one active job; expires in one hour.\n`+
          `Bass and drums are preserved; generated layers and mixes are saved locally.\n`+
          (command.binding_id ? `Paired Codex binding: ${command.binding_id}, epoch ${command.binding_epoch}.\n` : "Manual controls only.\n")+
          "Audio stays local. This connector currently supplies metadata, not remote listening. Stop revokes this session.";
        if (!await ports.approve(message)) return { ok: false, error: "cancelled" };
        await stillCurrent(); result = await service.approve(command.binding_id, command.binding_epoch);
      }
      if (command.type === "submit") result = await service.submit(command.request);
      if (command.type === "asset") result = await service.asset(command.asset_id);
      if (command.type === "export") {
        const dest = await ports.select("export"); if (!dest) return { ok: false, error: "cancelled" };
        await stillCurrent(); await service.exportFile(command.asset_id, dest); result = { exported: true };
      }
      if (command.type === "revoke" || command.type === "release") { await service.revoke(); result = await service.state(); }
      await stillCurrent(); return { ok: true, result };
    } catch (error: any) { return { ok: false, error: /^[a-z_]{1,70}$/.test(error.message) ? error.message : "invalid_request" }; }
  };
  const remote = async (request: { profileId: string; deviceId: string; installationId: string;
    bindingId: string; epoch: number; request: unknown }) => {
    const who = await ports.identity();
    if (who.profileId !== request.profileId || request.deviceId !== ports.deviceId ||
        request.installationId !== ports.installationId ||
        !await ports.checkBinding(request.bindingId, request.epoch)) throw Error("pairing_required");
    const result = await service.submit(request.request, { bindingId: request.bindingId, epoch: request.epoch });
    const current = await ports.identity();
    if (who.sessionId !== current.sessionId || who.profileId !== current.profileId ||
        !await ports.checkBinding(request.bindingId, request.epoch)) throw Error("grant_revoked");
    if (result && typeof result === "object" && "projects" in result) {
      const state = result as { projectId: string; projectName: string; projects: unknown[] };
      return { ...state, projects: [{ id: state.projectId, name: state.projectName }] };
    }
    return result;
  };
  return { handle, remote, service };
}
