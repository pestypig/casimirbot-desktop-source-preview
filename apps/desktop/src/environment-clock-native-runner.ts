import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { EnvironmentClockError, type EnvironmentClockProcessRunner } from "./environment-clock-supervisor";

type Run = Parameters<EnvironmentClockProcessRunner["run"]>[0];
const fail = (code: string): never => { throw new EnvironmentClockError(code); };
const hash = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
const validHash = (value: string) => /^[a-f0-9]{64}$/.test(value);
const regular = (file: string) => {
  if (!path.isAbsolute(file)) fail("clock_native_path_invalid");
  for (let cursor = file;; cursor = path.dirname(cursor)) {
    if (fs.lstatSync(cursor).isSymbolicLink()) fail("clock_native_path_invalid");
    if (path.dirname(cursor) === cursor) break;
  }
  const stat = fs.statSync(file);
  if (!stat.isFile() || stat.nlink !== 1) fail("clock_native_path_invalid");
};
const abortError = (signal: AbortSignal) => signal.reason instanceof EnvironmentClockError
  ? signal.reason : new EnvironmentClockError("clock_stopped");

/** Internal native host transport. Configuration and staging come only from a
 * trusted native owner; this class is not wired to a renderer or release policy.
 * It never falls back to direct/unconfined Node execution. */
export class WindowsClockNativeRunner implements EnvironmentClockProcessRunner {
  constructor(private readonly config: {
    helperPath: string; helperSha256: string; runtimeSha256: string; entrySha256: string;
    resolveLeaseRoot: (entryPath: string) => Promise<string>;
  }) {
    if (process.platform !== "win32" || !path.isAbsolute(config.helperPath) ||
        ![config.helperSha256, config.runtimeSha256, config.entrySha256].every(validHash))
      fail("clock_native_configuration_invalid");
    this.config = { ...config };
  }
  private verifyHelper(): void {
    regular(this.config.helperPath);
    if (hash(fs.readFileSync(this.config.helperPath)) !== this.config.helperSha256) fail("clock_native_helper_changed");
  }
  private async invoke(root: string, operation: "execute" | "recover", input?: Run): Promise<Buffer> {
    this.verifyHelper();
    if (input?.signal.aborted) throw abortError(input.signal);
    return new Promise((resolve, reject) => {
      const env: NodeJS.ProcessEnv = {};
      for (const key of ["SystemRoot", "USERPROFILE", "LOCALAPPDATA", "APPDATA"])
        if (process.env[key]) env[key] = process.env[key];
      env.windir = env.SystemRoot; env.TEMP = root; env.TMP = root;
      const child = spawn(this.config.helperPath,
        [operation, root, this.config.runtimeSha256, this.config.entrySha256, String(process.pid)],
        { cwd: root, shell: false, windowsHide: true, env, stdio: ["pipe", "pipe", "pipe"] });
      let failure: EnvironmentClockError | undefined, output: Buffer | undefined;
      let bytes = 0, stderrBytes = 0, pending = "", prepared = false, sentGo = false, recovered = false, closed = false;
      const cancel = (error: EnvironmentClockError) => {
        failure ??= error;
        try { child.kill("SIGKILL"); } catch { /* Wait for the owned handle's close. */ }
      };
      const abort = () => cancel(abortError(input!.signal));
      input?.signal.addEventListener("abort", abort, { once: true });
      if (input?.signal.aborted) abort();
      const timer = setTimeout(() => cancel(new EnvironmentClockError("clock_native_helper_timeout")), 10000);
      child.on("error", () => cancel(new EnvironmentClockError("clock_native_spawn_failed")));
      child.stdin.on("error", () => cancel(new EnvironmentClockError("clock_native_input_failed")));
      child.stdout.on("error", () => cancel(new EnvironmentClockError("clock_native_output_failed")));
      child.stderr.on("error", () => cancel(new EnvironmentClockError("clock_native_output_failed")));
      child.stderr.on("data", (chunk: Buffer) => {
        stderrBytes += chunk.length;
        if (stderrBytes > 4096) cancel(new EnvironmentClockError("clock_native_output_limit"));
      });
      child.stdout.on("data", (chunk: Buffer) => {
        bytes += chunk.length;
        if (bytes > 96 * 1024) { cancel(new EnvironmentClockError("clock_native_output_limit")); return; }
        pending += chunk.toString("utf8");
        while (pending.includes("\n")) {
          const end = pending.indexOf("\n"), line = pending.slice(0, end); pending = pending.slice(end + 1);
          try {
            const frame = JSON.parse(line);
            if (frame.version !== 1) fail("clock_native_protocol_invalid");
            if (operation === "recover" && frame.type === "recovered" && !recovered && Object.keys(frame).length === 2) {
              recovered = true; continue;
            }
            if (operation !== "execute") fail("clock_native_protocol_invalid");
            const execution: Run = input ?? fail("clock_native_protocol_invalid");
            if (frame.type === "prepared" && !prepared && Object.keys(frame).length === 3 &&
                Number.isSafeInteger(frame.pid) && frame.pid > 0) {
              prepared = true; execution.onSpawn(frame.pid);
              void Promise.resolve().then(() => {
                if (failure || closed || execution.signal.aborted) throw abortError(execution.signal);
                return execution.beforeExecute();
              }).then(() => {
                if (failure || closed || execution.signal.aborted) throw abortError(execution.signal);
                sentGo = true; child.stdin.write(Buffer.from([0x47]));
              }).catch(error => cancel(error instanceof EnvironmentClockError ? error : new EnvironmentClockError("clock_admission_or_execution_failed")));
              continue;
            }
            if (frame.type !== "result" || !sentGo || output || Object.keys(frame).length !== 3 ||
                typeof frame.outputBase64 !== "string") fail("clock_native_protocol_invalid");
            const decoded = Buffer.from(frame.outputBase64, "base64");
            if (decoded.length > 65536 || decoded.toString("base64") !== frame.outputBase64) fail("clock_native_protocol_invalid");
            output = decoded;
          } catch { cancel(new EnvironmentClockError("clock_native_protocol_invalid")); }
        }
      });
      child.on("close", (code, signal) => {
        closed = true; clearTimeout(timer); input?.signal.removeEventListener("abort", abort);
        if (failure || code !== 0 || signal || stderrBytes || pending.trim() ||
            (operation === "execute" ? !output : !recovered)) {
          reject(failure ?? new EnvironmentClockError("clock_native_execution_failed")); return;
        }
        resolve(output ?? Buffer.alloc(0));
      });
      if (operation === "execute" && input) {
        const prefix = Buffer.alloc(4); prefix.writeInt32LE(input.input.length);
        child.stdin.write(Buffer.concat([prefix, input.input])); // Keep stdin open through completion.
      }
    });
  }
  async run(input: Run): Promise<Buffer> {
    if (input.signal.aborted) throw abortError(input.signal);
    if (!input.input.length || input.input.length > 65536) fail("clock_request_invalid");
    regular(input.entryPath);
    if (hash(fs.readFileSync(input.entryPath)) !== this.config.entrySha256) fail("clock_native_entry_changed");
    const root = await this.config.resolveLeaseRoot(input.entryPath);
    if (!path.isAbsolute(root) || fs.realpathSync(root).toLowerCase() !== path.resolve(root).toLowerCase()) fail("clock_native_path_invalid");
    try { return await this.invoke(root, "execute", input); }
    catch (error) {
      // Cancellation must confirm lease cleanup before the supervisor frees its
      // slot or an installer acquires its mutation fence. Eligibility is not
      // required for cleanup. An uncertain cleanup remains fenced.
      try { await this.invoke(root, "recover"); }
      catch { return fail("clock_stop_unconfirmed"); }
      throw error;
    }
  }
}
