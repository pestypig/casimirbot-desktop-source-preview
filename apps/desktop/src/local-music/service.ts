import path from "node:path";
import { mkdir, readFile, writeFile, copyFile, stat, realpath, readdir } from "node:fs/promises";
import { createHash, randomUUID } from "node:crypto";
import { renameSync } from "node:fs";
import { aceStepSynthesisParameters, localMusicRequestSchema } from "../../../../shared/noisegen-local-provider";
import type { MusicAsset, MusicStudioState } from "../../../../shared/local-music/studio";
import { MusicProcess } from "./process";
import { fileHash, verifyMusicRuntime, verifyMusicSeparator, type MusicRuntime } from "./runtime";
import { validateMusicWav } from "./wav";

export type MusicIdentity = { profileId: string; sessionId: string };
type Project = { id: string; name: string; assets: MusicAsset[]; config?: MusicRuntime };
type Grant = { id: string; owner: string; until: number; remaining: number; operationsRemaining: number;
  bindingId: string | null; bindingEpoch: number | null; allowed: Set<string> };
const ref = (kind: string) => `${kind}:${randomUUID()}`;
const key = (who: MusicIdentity) => createHash("sha256").update(JSON.stringify(who)).digest("hex");
export class LocalMusicService {
  private project?: Project;
  private owner?: string;
  private grant?: Grant;
  private epoch = 0;
  private busy = false;
  private jobs = new Map<string, { id: string; requestId: string; status: string; error?: string }>();
  private requests = new Map<string, { payload: string; job: string }>();
  private worker: MusicProcess;
  private monitor?: ReturnType<typeof setInterval>;
  constructor(private ports: { userData: string; workerPath: string;
    identity: () => Promise<MusicIdentity>; checkBinding: (id: string, epoch: number) => Promise<boolean>;
    process?: MusicProcess }) { this.worker = ports.process ?? new MusicProcess(ports.workerPath); }
  private async root() {
    const who = await this.ports.identity();
    const owner = key(who);
    if (this.owner !== owner) {
      await this.revoke(); this.project = undefined; this.jobs.clear(); this.requests.clear();
      this.owner = owner;
      const root = path.join(this.ports.userData, "local-music", createHash("sha256").update(who.profileId).digest("hex"));
      await mkdir(root, { recursive: true });
      try { this.project = JSON.parse(await readFile(path.join(root, "project.json"), "utf8")); }
      catch (error: any) { if (error.code !== "ENOENT") throw Error("project_store_invalid"); }
      if (!this.project) this.project = { id: ref("project"), name: "Local music", assets: [] };
    }
    return path.join(this.ports.userData, "local-music", createHash("sha256").update(who.profileId).digest("hex"));
  }
  private async save() { const root = await this.root();
    const projects = path.join(root, "projects"); await mkdir(projects, { recursive: true });
    await writeFile(path.join(projects, this.project!.id.slice(8)+".json"), JSON.stringify(this.project));
    const temporary = path.join(root, `project-${randomUUID()}.json`);
    await writeFile(temporary, JSON.stringify(this.project), { flag: "wx", mode: 0o600 });
    const { rename } = await import("node:fs/promises");
    await rename(temporary, path.join(root, "project.json")); }
  async state(): Promise<MusicStudioState> {
    const root = await this.root();
    const projects: { id: string; name: string }[] = [];
    for (const file of await readdir(path.join(root, "projects")).catch(() => [] as string[])) {
      if (!/^[a-f0-9-]+\.json$/.test(file)) continue;
      const stored = JSON.parse(await readFile(path.join(root, "projects", file), "utf8"));
      projects.push({ id: stored.id, name: stored.name });
    }
    if (this.grant && !await this.current()) await this.revoke();
    return { configured: !!this.project!.config, projectId: this.project!.id,
      projectName: this.project!.name, projects, runtimeRef: "runtime:local", modelRef: "model:base",
      assets: this.project!.assets.map(({ file, ...a }) => a),
      grant: this.grant ? { id: this.grant.id, remaining: this.grant.remaining,
        expiresAt: new Date(this.grant.until).toISOString(), bindingId: this.grant.bindingId } : null,
      jobs: [...this.jobs.values()].slice(-20) };
  }
  async configure(config: MusicRuntime) {
    await this.root(); await this.revoke();
    const owner = this.owner;
    await verifyMusicRuntime(config);
    const storage = await realpath(config.storage), runtime = await realpath(config.root);
    if (storage.toLowerCase() === runtime.toLowerCase() ||
        storage.toLowerCase().startsWith(runtime.toLowerCase()+path.sep)) throw Error("storage_must_be_outside_runtime");
    if (key(await this.ports.identity()) !== owner) throw Error("account_mismatch");
    this.project!.config = { ...config, storage };
    await this.save(); return this.state();
  }
  async newProject(name: string) {
    await this.root(); await this.revoke(); await this.save();
    this.project = { id: ref("project"), name, assets: [], config: this.project!.config };
    this.jobs.clear(); this.requests.clear(); await this.save(); return this.state();
  }
  async openProject(id: string) {
    const root = await this.root(); await this.revoke();
    if (!/^project:[a-f0-9-]{36}$/.test(id)) throw Error("project_mismatch");
    const project = JSON.parse(await readFile(path.join(root, "projects", id.slice(8)+".json"), "utf8"));
    if (project.id !== id) throw Error("project_mismatch");
    this.project = project; this.jobs.clear(); this.requests.clear();
    await this.save(); return this.state();
  }
  async configureSeparator(python: string, repo: string) {
    await this.root(); await this.revoke();
    if (!this.project!.config) throw Error("not_configured");
    if (!(await stat(python)).isFile() || !(await stat(repo)).isDirectory()) throw Error("separator_unconfigured");
    const config = { ...this.project!.config, demucs_python: python, demucs_repo: repo };
    await verifyMusicSeparator(config); this.project!.config = config;
    await this.save(); return this.state();
  }
  private async file(assetId: string) {
    const asset = this.project!.assets.find(a => a.id === assetId);
    if (!asset || !this.project!.config) throw Error("asset_not_granted");
    const root = path.join(this.project!.config.storage, this.project!.id.replace(":", "-"));
    const file = await realpath(path.join(root, asset.file));
    const base = await realpath(root);
    if (!file.startsWith(base+path.sep) || await fileHash(file) !== asset.sha256) throw Error("asset_identity_changed");
    return file;
  }
  async importFile(source: string, role: string) {
    await this.root(); await this.revoke();
    const config = this.project!.config;
    if (!config) throw Error("not_configured");
    if ((await stat(source)).size > 100*1024*1024) throw Error("audio_too_large");
    const ext = path.extname(source).toLowerCase();
    if (![".wav", ".mp3", ".flac", ".ogg", ".m4a"].includes(ext)) throw Error("invalid_audio");
    const relative = `inputs/${randomUUID()}${ext}`;
    const dest = path.join(config.storage, this.project!.id.replace(":", "-"), relative);
    await mkdir(path.dirname(dest), { recursive: true }); await copyFile(source, dest);
    this.project!.assets.push({ id: ref("asset"), role, label: path.basename(source),
      file: relative, sha256: await fileHash(dest) });
    await this.save(); return this.state();
  }
  async approve(bindingId?: string, bindingEpoch?: number) {
    await this.root(); await this.revoke();
    if (!this.project!.config || !this.project!.assets.length) throw Error("inputs_required");
    if (bindingId && (!bindingEpoch || !await this.ports.checkBinding(bindingId, bindingEpoch)))
      throw Error("pairing_required");
    this.grant = { id: ref("grant"), owner: this.owner!, until: Date.now()+3600_000,
      remaining: 10, operationsRemaining: 100, bindingId: bindingId ?? null, bindingEpoch: bindingEpoch ?? null,
      allowed: new Set(this.project!.assets.map(a => a.id)) };
    this.monitor = setInterval(() => { void this.current().then(ok => { if (!ok) return this.revoke(); })
      .catch(() => this.revoke()).catch(() => {}); }, 2000); this.monitor.unref();
    return this.state();
  }
  async importBytes(name: string, base64: string, role: string) {
    await this.root(); await this.revoke();
    const config = this.project!.config;
    if (!config) throw Error("not_configured");
    const data = Buffer.from(base64, "base64"), ext = path.extname(name).toLowerCase();
    if (data.length > 24*1024*1024 || data.toString("base64") !== base64 ||
        ![".wav", ".mp3", ".flac", ".ogg", ".m4a"].includes(ext)) throw Error("invalid_audio");
    const relative = `inputs/${randomUUID()}${ext}`;
    const dest = path.join(config.storage, this.project!.id.replace(":", "-"), relative);
    await mkdir(path.dirname(dest), { recursive: true }); await writeFile(dest, data, { flag: "wx" });
    this.project!.assets.push({ id: ref("asset"), role, label: name, file: relative,
      sha256: await fileHash(dest) }); await this.save(); return this.state();
  }
  private async current() {
    const g = this.grant;
    if (!g || g.until <= Date.now()) return false;
    try { return key(await this.ports.identity()) === g.owner && (!g.bindingId ||
      await this.ports.checkBinding(g.bindingId, g.bindingEpoch!)); } catch { return false; }
  }
  async revoke() { this.epoch++; this.grant = undefined; clearInterval(this.monitor);
    this.monitor = undefined;
    for (const job of this.jobs.values()) if (["running", "queued"].includes(job.status)) job.status = "invalidated";
    await this.worker.stop(); this.busy = false; }
  async asset(assetId: string) {
    await this.root(); const file = await this.file(assetId);
    if ((await stat(file)).size > 24*1024*1024) throw Error("audio_too_large");
    const data = await readFile(file);
    return { mime: path.extname(file) === ".mp3" ? "audio/mpeg" : "audio/wav", base64: data.toString("base64") };
  }
  async exportFile(assetId: string, destination: string) { await this.root();
    await copyFile(await this.file(assetId), destination); }
  async submit(raw: unknown, pairing?: { bindingId: string; epoch: number }) {
    await this.root();
    const request = localMusicRequestSchema.parse(raw), g = this.grant;
    if (!g || !await this.current() || request.grant_id !== g.id) throw Error("grant_required");
    if (request.project_id !== this.project!.id) throw Error("project_mismatch");
    if (pairing && (pairing.bindingId !== g.bindingId || pairing.epoch !== g.bindingEpoch)) throw Error("pairing_required");
    if (request.operation === "inspect" || request.operation === "projects_list") return this.state();
    if (request.operation === "artifact_read") throw Error("host_audio_unsupported");
    if (request.operation === "job_read") {
      const job = this.jobs.get(request.job_id); if (!job) throw Error("job_not_found"); return job;
    }
    if (request.operation === "cancel" || request.operation === "release") {
      if (request.operation === "cancel" && !this.jobs.has(request.job_id)) throw Error("job_not_found");
      await this.revoke(); return this.state();
    }
    const payload = JSON.stringify(request), prior = this.requests.get(request.request_id);
    if (prior) { if (prior.payload !== payload) throw Error("duplicate_request"); return this.jobs.get(prior.job); }
    if (this.busy) throw Error("job_busy");
    if (g.operationsRemaining <= 0) throw Error("operation_limit_reached");
    if (request.operation === "generate_synth" && g.remaining <= 0) throw Error("generation_limit_reached");
    const sources = request.operation === "separate" ? [request.source_asset_id]
      : request.operation === "generate_synth" ? [request.recipe.backing.bass_asset_id, request.recipe.backing.drums_asset_id]
      : this.project!.assets.filter(a => a.takeId === request.take_id && ["backing", "raw_synth"].includes(a.role)).map(a => a.id);
    if (!sources.length || sources.some(id => !g.allowed.has(id))) throw Error("asset_not_granted");
    if (request.operation === "generate_synth" &&
        (this.project!.assets.find(a => a.id === sources[0])?.role !== "bass" ||
         this.project!.assets.find(a => a.id === sources[1])?.role !== "drums")) throw Error("invalid_backing_roles");
    if (request.operation === "generate_synth" && (request.recipe.runtime_ref !== "runtime:local" ||
        request.recipe.model_ref !== "model:base")) throw Error("runtime_identity_changed");
    this.busy = true;
    const reservationEpoch = this.epoch;
    let files: string[];
    try {
      files = await Promise.all(sources.map(id => this.file(id)));
      if (reservationEpoch !== this.epoch || this.grant !== g || !await this.current()) throw Error("grant_revoked");
    } catch (error) { if (reservationEpoch === this.epoch) this.busy = false; throw error; }
    g.operationsRemaining--;
    if (request.operation === "generate_synth") g.remaining--;
    const job = { id: ref("job"), requestId: request.request_id, status: "running", error: undefined as string | undefined };
    this.jobs.set(job.id, job); this.requests.set(request.request_id, { payload, job: job.id });
    const epoch = this.epoch, config = this.project!.config!, project = this.project!;
    void (async () => {
      try {
        if (request.operation === "generate_synth") await verifyMusicRuntime(config, false);
        if (epoch !== this.epoch || !await this.current()) return;
        const relative = `jobs/${job.id.slice(4)}`, folder = path.join(config.storage, project.id.replace(":", "-"), relative);
        const data: Record<string, unknown> = { action: request.operation === "generate_synth" ? "generate" : request.operation, folder };
        if (request.operation === "generate_synth") Object.assign(data, { sources: { bass: files[0], drums: files[1] },
          recipe: request.recipe, parameters: aceStepSynthesisParameters(request.recipe.synthesis) });
        if (request.operation === "separate") Object.assign(data, { source: files[0], clip: request.clip });
        if (request.operation === "separate") {
          await verifyMusicSeparator(config); await this.worker.stop();
          if (epoch !== this.epoch || !await this.current()) return;
        }
        if (request.operation === "mix") {
          const byRole = Object.fromEntries(sources.map((id, i) => [project.assets.find(a => a.id === id)!.role, files[i]]));
          Object.assign(data, { backing: byRole.backing, synth: byRole.raw_synth, mix: request.mix });
        }
        const result = await this.worker.run(config, data);
        if (epoch !== this.epoch || !await this.current()) return;
        if (!result.ok) throw Error(result.error);
        const added: MusicAsset[] = [];
        for (const [role, filename] of Object.entries(result.files as Record<string, string>)) {
          if (!/^[a-z-]+\.wav$/.test(filename) || !["bass", "drums", "other", "vocals", "backing", "raw_synth", "synth", "mix"].includes(role)) throw Error("worker_failed");
          const file = path.join(folder, filename);
          const audio = await validateMusicWav(file, role === "mix" || role === "synth");
          added.push({ id: ref("asset"), role, label: `${role} · ${new Date().toLocaleTimeString()}`,
            file: `${relative}/${filename}`, sha256: await fileHash(file), seconds: audio.seconds,
            takeId: `take:${job.id.slice(4)}`,
            ...(request.operation === "mix" ? { sourceTakeId: request.take_id } : {}) });
        }
        await writeFile(path.join(folder, "recipe.json"), JSON.stringify({ request,
          input_hashes: sources.map(id => project.assets.find(a => a.id === id)!.sha256), master_gain: result.master_gain }));
        if (epoch !== this.epoch || !await this.current()) return;
        const snapshot = { ...project, assets: [...project.assets, ...added] };
        const root = await this.root(), directory = path.join(root, "projects");
        await mkdir(directory, { recursive: true });
        const pending = path.join(root, `result-${randomUUID()}.pending`);
        const indexPending = path.join(directory, `result-${randomUUID()}.pending`);
        await writeFile(pending, JSON.stringify(snapshot), { flag: "wx", mode: 0o600 });
        await writeFile(indexPending, JSON.stringify(snapshot), { flag: "wx", mode: 0o600 });
        if (epoch !== this.epoch || !await this.current() || this.project !== project) return;
        // No await between the final epoch check, durable publication and visible state.
        // Native Stop cannot interleave with this short commit section.
        if (epoch !== this.epoch) return;
        renameSync(indexPending, path.join(directory, project.id.slice(8)+".json"));
        renameSync(pending, path.join(root, "project.json"));
        this.project = snapshot; added.forEach(a => g.allowed.add(a.id));
        job.status = "succeeded";
      } catch (error: any) { if (epoch === this.epoch) { job.status = "failed";
        job.error = /^[a-z_]{1,70}$/.test(error.message) ? error.message : "worker_failed"; } }
      finally { if (epoch === this.epoch) this.busy = false; }
    })();
    return job;
  }
}
