import { spawn, execFile, type ChildProcessWithoutNullStreams } from "node:child_process";
import { createInterface } from "node:readline";
import path from "node:path";
import { mkdir } from "node:fs/promises";
import type { MusicRuntime } from "./runtime";

export class MusicProcess {
  private child?: ChildProcessWithoutNullStreams;
  private revision = 0;
  private pending?: { resolve: (v: any) => void; reject: (e: Error) => void };
  constructor(private worker: string, private diagnostics: (message: string) => void = () => {}) {}
  async run(config: MusicRuntime, data: Record<string, unknown>) {
    this.diagnostics(`dispatch=${String(data.action)}\n`);
    const revision = this.revision;
    if (this.pending) throw Error("job_busy");
    if (!this.child) {
      const cache = path.join(config.storage, "worker-cache");
      await mkdir(cache, { recursive: true });
      if (revision !== this.revision) throw Error("cancelled");
      const child = spawn(config.python, ["-I", "-B", this.worker], { windowsHide: true,
        cwd: cache, env: { ...Object.fromEntries(["SystemRoot", "WINDIR", "PATH", "PATHEXT", "COMSPEC",
          "USERPROFILE", "APPDATA", "LOCALAPPDATA", "PROGRAMDATA"].filter(k => process.env[k])
          .map(k => [k, process.env[k]])), TEMP: cache, TMP: cache,
          CB_MUSIC_PARENT_PID: String(process.pid),
          PYTHONDONTWRITEBYTECODE: "1", HF_HOME: cache, TORCH_HOME: cache,
          HF_HUB_OFFLINE: "1", TRANSFORMERS_OFFLINE: "1", MODELSCOPE_OFFLINE: "1",
          HF_HUB_DISABLE_TELEMETRY: "1", GRADIO_ANALYTICS_ENABLED: "False",
          ACESTEP_PROJECT_ROOT: config.ace_root,
          ACESTEP_CHECKPOINTS_DIR: path.join(config.ace_root, "checkpoints"),
          OMP_NUM_THREADS: "4", MKL_NUM_THREADS: "4", CUDA_LAUNCH_BLOCKING: "1",
          CUDA_MODULE_LOADING: "LAZY", PYTHONIOENCODING: "utf-8" } });
      this.child = child;
      createInterface({ input: child.stdout }).on("line", line => {
        if (this.child !== child) return;
        if (!line.startsWith("CB_MUSIC:")) return;
        this.diagnostics("worker_response_received\n");
        const pending = this.pending; this.pending = undefined;
        try { pending?.resolve(JSON.parse(line.slice(9))); }
        catch { pending?.reject(Error("worker_failed")); }
      });
      // Drain logs without projecting arbitrary Python text or local paths to MCP.
      child.stderr.on("data", chunk => this.diagnostics(String(chunk)));
      const ended = () => { if (this.child !== child) return; this.child = undefined;
        this.pending?.reject(Error("worker_failed")); this.pending = undefined; };
      child.once("error", ended); child.once("exit", code => {
        this.diagnostics(`\nworker_exit=${code}\n`); ended();
      });
      child.stdin.on("error", ended);
    }
    return new Promise<any>((resolve, reject) => {
      const timeout = setTimeout(() => { void this.stop(); reject(Error("worker_timeout")); }, 600_000);
      this.pending = { resolve: value => { clearTimeout(timeout); resolve(value); },
        reject: error => { clearTimeout(timeout); reject(error); } };
      this.child!.stdin.write(JSON.stringify({ ...data, config }) + "\n");
    });
  }
  async stop() {
    this.revision++;
    const child = this.child;
    this.pending?.reject(Error("cancelled")); this.pending = undefined;
    if (!child || child.exitCode !== null) { this.child = undefined; return; }
    if (process.platform === "win32" && child.pid) {
      await new Promise<void>((resolve, reject) => execFile("taskkill", ["/PID", String(child.pid),
        "/T", "/F"], { windowsHide: true }, error => error && child.exitCode === null ? reject(error) : resolve()));
    } else child.kill("SIGKILL");
    if (this.child === child) this.child = undefined;
  }
}
