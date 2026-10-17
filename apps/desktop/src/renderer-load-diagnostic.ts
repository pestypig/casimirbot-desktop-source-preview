// Fixed labels only: never retain URLs, error descriptions, page text or credentials.
export type RendererLoadDiagnostic =
  | { kind: "load_started" | "load_finished" | "ready_to_show" | "preload_failed" | "load_rejected" }
  | { kind: "load_failed"; errorCode: number; isMainFrame: boolean }
  | { kind: "renderer_gone"; reason: string; exitCode: number };

const boundedCode = (value: number): string =>
  Number.isSafeInteger(value) && Math.abs(value) <= 65535 ? String(value) : "unknown";
const reasons = new Set([
  "clean-exit", "abnormal-exit", "killed", "crashed", "oom",
  "launch-failed", "integrity-failure", "memory-eviction",
]);

export const rendererLoadDiagnosticLabel = (event: RendererLoadDiagnostic): string => {
  switch (event.kind) {
    case "load_failed":
      return `renderer load_failed code=${boundedCode(event.errorCode)} frame=${event.isMainFrame === true ? "main" : "sub"}`;
    case "renderer_gone":
      return `renderer renderer_gone reason=${reasons.has(event.reason) ? event.reason : "unknown"} code=${boundedCode(event.exitCode)}`;
    default:
      return `renderer ${event.kind}`;
  }
};
