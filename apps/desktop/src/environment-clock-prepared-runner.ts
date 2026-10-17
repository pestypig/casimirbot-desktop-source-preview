import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { EnvironmentClockError, type EnvironmentClockProcessRunner } from "./environment-clock-supervisor";

type Run = Parameters<EnvironmentClockProcessRunner["run"]>[0];
type Config = { helperPath: string; helperSha256: string; runtimeSha256: string;
  entrySha256: string; entryPath: string; leaseRoot: string };
type Outcome = { output?: Buffer; error?: EnvironmentClockError };
const error = (code: string) => new EnvironmentClockError(code);
const sha = (file: string) => createHash("sha256").update(fs.readFileSync(file)).digest("hex");
const regular = (file: string) => {
  if (!path.isAbsolute(file)) throw error("clock_native_path_invalid");
  for (let cursor = file;; cursor = path.dirname(cursor)) {
    if (fs.lstatSync(cursor).isSymbolicLink()) throw error("clock_native_path_invalid");
    if (path.dirname(cursor) === cursor) break;
  }
  const stat = fs.statSync(file);
  if (!stat.isFile() || stat.nlink !== 1) throw error("clock_native_path_invalid");
};
const aborted = (signal: AbortSignal) => signal.reason instanceof EnvironmentClockError
  ? signal.reason : error("clock_stopped");

/** Internal one-shot transport. No account, installation or request authority
 * originates here. A trusted host prepares exact staged bytes; the existing
 * supervisor supplies request deadlines, admission and durable evidence. */
export class WindowsPreparedClockSession implements EnvironmentClockProcessRunner {
  private readonly config: Config;
  private readonly child: ChildProcessWithoutNullStreams;
  private readonly ready: Promise<void>;
  private resolveReady!: () => void;
  private rejectReady!: (reason: EnvironmentClockError) => void;
  private readonly settled: Promise<Outcome>;
  private resolveSettled!: (result: Outcome) => void;
  private phase: "preparing" | "ready" | "executing" | "cleaning" | "closed" = "preparing";
  private pid?: number;
  private consumed = false;
  private sentGo = false;
  private failure?: EnvironmentClockError;
  private output?: Buffer;
  private timer?: ReturnType<typeof setTimeout>;
  private removeExecutionAbort?: () => void;

  static async prepare(config: Config, signal: AbortSignal): Promise<WindowsPreparedClockSession> {
    if (signal.aborted) throw aborted(signal);
    const session = new WindowsPreparedClockSession(config, signal);
    await session.ready;
    if (signal.aborted || session.phase !== "ready") {
      await session.stop(); throw aborted(signal);
    }
    return session;
  }
  private constructor(config: Config, signal: AbortSignal) {
    this.config = { ...config };
    if (process.platform !== "win32" || ![config.helperSha256, config.runtimeSha256, config.entrySha256]
      .every(value => /^[a-f0-9]{64}$/.test(value))) throw error("clock_native_configuration_invalid");
    this.verifyHelper(); regular(config.entryPath);
    if (sha(config.entryPath) !== config.entrySha256) throw error("clock_native_entry_changed");
    if (!path.isAbsolute(config.leaseRoot) ||
      fs.realpathSync(config.leaseRoot).toLowerCase() !== path.resolve(config.leaseRoot).toLowerCase()) throw error("clock_native_path_invalid");
    this.ready = new Promise((resolve, reject) => { this.resolveReady = resolve; this.rejectReady = reject; });
    this.settled = new Promise(resolve => { this.resolveSettled = resolve; });
    this.child = this.spawn("prepare");
    const abort = () => this.cancel(aborted(signal));
    signal.addEventListener("abort", abort, { once: true });
    let pending = "", bytes = 0, stderrBytes = 0;
    this.child.stdin.on("error", () => this.cancel(error("clock_native_input_failed")));
    this.child.on("error", () => this.cancel(error("clock_native_spawn_failed")));
    this.child.stdout.on("error", () => this.cancel(error("clock_native_output_failed")));
    this.child.stderr.on("error", () => this.cancel(error("clock_native_output_failed")));
    this.child.stderr.on("data", (chunk: Buffer) => {
      stderrBytes += chunk.length;
      if (stderrBytes > 4096) this.cancel(error("clock_native_output_limit"));
    });
    this.child.stdout.on("data", (chunk: Buffer) => {
      bytes += chunk.length;
      if (bytes > 96 * 1024) { this.cancel(error("clock_native_output_limit")); return; }
      pending += chunk.toString("utf8");
      while (pending.includes("\n")) {
        const end = pending.indexOf("\n"), line = pending.slice(0, end); pending = pending.slice(end + 1);
        try { this.frame(JSON.parse(line)); } catch { this.cancel(error("clock_native_protocol_invalid")); }
      }
    });
    this.child.once("close", (code, nativeSignal) => {
      signal.removeEventListener("abort", abort); this.removeExecutionAbort?.();
      clearTimeout(this.timer); this.phase = "cleaning";
      if (!this.failure && (code !== 0 || nativeSignal || stderrBytes || pending.trim() || !this.output))
        this.failure = error("clock_native_execution_failed");
      void this.finish();
    });
    this.arm(10000, "clock_preparation_timeout");
    if (signal.aborted) abort();
  }
  private verifyHelper(): void {
    regular(this.config.helperPath);
    if (sha(this.config.helperPath) !== this.config.helperSha256) throw error("clock_native_helper_changed");
  }
  private spawn(mode: "prepare" | "recover"): ChildProcessWithoutNullStreams {
    const env: NodeJS.ProcessEnv = {};
    for (const key of ["SystemRoot", "USERPROFILE", "LOCALAPPDATA", "APPDATA"])
      if (process.env[key]) env[key] = process.env[key];
    env.windir = env.SystemRoot; env.TEMP = this.config.leaseRoot; env.TMP = this.config.leaseRoot;
    return spawn(this.config.helperPath, [mode, this.config.leaseRoot, this.config.runtimeSha256,
      this.config.entrySha256, String(process.pid)], { cwd: this.config.leaseRoot, shell: false,
      windowsHide: true, env, stdio: ["pipe", "pipe", "pipe"] });
  }
  private arm(ms: number, code: string): void {
    clearTimeout(this.timer); this.timer = setTimeout(() => this.cancel(error(code)), ms);
  }
  private cancel(reason: EnvironmentClockError): void {
    if (this.phase === "closed" || this.phase === "cleaning") return;
    this.failure ??= reason;
    try { this.child.kill("SIGKILL"); } catch { /* Closure/recovery determines cleanup. */ }
  }
  private frame(frame: any): void {
    if (this.failure || frame?.version !== 2) throw error("clock_native_protocol_invalid");
    if (frame.type === "ready" && this.phase === "preparing" && Object.keys(frame).length === 3 &&
      Number.isSafeInteger(frame.pid) && frame.pid > 0) {
      this.pid = frame.pid; this.phase = "ready"; this.arm(5000, "clock_prepared_idle_timeout");
      this.resolveReady(); return;
    }
    if (frame.type !== "result" || this.phase !== "executing" || !this.sentGo || this.output ||
      Object.keys(frame).length !== 3 || typeof frame.outputBase64 !== "string") throw error("clock_native_protocol_invalid");
    const output = Buffer.from(frame.outputBase64, "base64");
    if (output.length > 65536 || output.toString("base64") !== frame.outputBase64) throw error("clock_native_protocol_invalid");
    this.output = output;
  }
  private async recover(): Promise<void> {
    this.verifyHelper();
    const child = this.spawn("recover");
    await new Promise<void>((resolve, reject) => {
      let stdout = "", stderrBytes = 0, failed = false;
      const kill = () => { failed = true; try { child.kill("SIGKILL"); } catch { } };
      const timer = setTimeout(kill, 10000);
      child.on("error", kill); child.stdin.on("error", kill);
      child.stdout.on("error", kill); child.stderr.on("error", kill);
      child.stdout.on("data", (bytes: Buffer) => { stdout += bytes.toString("utf8"); if (stdout.length > 256) kill(); });
      child.stderr.on("data", (bytes: Buffer) => { stderrBytes += bytes.length; if (stderrBytes > 4096) kill(); });
      child.once("close", (code, signal) => {
        clearTimeout(timer);
        try {
          const frame = JSON.parse(stdout);
          if (failed || code !== 0 || signal || stderrBytes || frame?.version !== 2 ||
            frame.type !== "recovered" || Object.keys(frame).length !== 2) throw error("clock_stop_unconfirmed");
          resolve();
        } catch { reject(error("clock_stop_unconfirmed")); }
      });
      child.stdin.end();
    });
  }
  private async finish(): Promise<void> {
    if (this.failure) {
      try { await this.recover(); } catch { this.failure = error("clock_stop_unconfirmed"); }
    }
    this.phase = "closed";
    if (this.failure) this.rejectReady(this.failure);
    this.resolveSettled({ error: this.failure, output: this.failure ? undefined : this.output });
  }
  async run(input: Run): Promise<Buffer> {
    if (this.consumed) throw error("clock_prepared_already_used");
    this.consumed = true;
    if (this.phase !== "ready" || this.failure) {
      const outcome = await this.settled; throw outcome.error ?? error("clock_prepared_not_ready");
    }
    if (input.entryPath !== this.config.entryPath || !input.input.length || input.input.length > 65536) {
      this.cancel(error("clock_request_invalid"));
    } else if (input.signal.aborted) this.cancel(aborted(input.signal));
    else {
      const bytes = Buffer.from(input.input); this.phase = "executing";
      const abort = () => this.cancel(aborted(input.signal));
      input.signal.addEventListener("abort", abort, { once: true });
      this.removeExecutionAbort = () => input.signal.removeEventListener("abort", abort);
      if (input.signal.aborted) abort();
      void Promise.resolve().then(async () => {
        if (this.failure || this.phase !== "executing") return;
        input.onSpawn(this.pid!); await input.beforeExecute();
        if (this.failure || this.phase !== "executing" || input.signal.aborted) return;
        const prefix = Buffer.alloc(4); prefix.writeInt32LE(bytes.length);
        this.sentGo = true; this.arm(10000, "clock_native_helper_timeout");
        this.child.stdin.write(Buffer.concat([prefix, bytes, Buffer.from([0x47])]));
      }).catch(reason => this.cancel(reason instanceof EnvironmentClockError ? reason : error("clock_admission_or_execution_failed")));
    }
    const outcome = await this.settled;
    if (outcome.error) throw outcome.error;
    return outcome.output!;
  }
  async stop(): Promise<void> {
    this.cancel(error("clock_stopped"));
    const outcome = await this.settled;
    if (outcome.error?.code === "clock_stop_unconfirmed") throw outcome.error;
  }
  status(): { phase: string; pid?: number; consumed: boolean } {
    return { phase: this.phase, pid: this.phase === "closed" ? undefined : this.pid, consumed: this.consumed };
  }
}
