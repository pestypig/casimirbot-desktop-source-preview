import { z } from "zod";
import { HELIX_SYSTEM_CLOCK_READ_CAPABILITY, helixEnvironmentConnectorProbeRequestSchema } from "../../../shared/helix-environment-connector";
import { PrivateDesktopOwnerError, type PrivateEnvironmentDesktopOwner } from "./environment-private-desktop-owner";
import { EnvironmentClockError } from "./environment-clock-supervisor";
import { PrivateRuntimeArtifactError } from "./environment-private-runtime-artifacts";

type Frame = { url: string };
type Sender<S> = { session: S; mainFrame: Frame; isDestroyed: () => boolean };
type Event<S> = { sender: Sender<S>; senderFrame?: Frame | null };
const requestSchema = helixEnvironmentConnectorProbeRequestSchema.extend({
  capability_id: z.literal(HELIX_SYSTEM_CLOCK_READ_CAPABILITY), capability_version: z.literal(1),
  arguments: z.object({ clock: z.literal("monotonic") }).strict(),
  constraints: helixEnvironmentConnectorProbeRequestSchema.shape.constraints.extend({ max_duration_ms: z.number().int().positive().max(5000) }),
}).refine(value => Date.parse(value.created_at) <= Date.parse(value.deadline_at));

const fail = (code: string): never => { throw new PrivateDesktopOwnerError(code); };
const parseRequest = (args: unknown[]) => {
  if (args.length !== 1) return fail("private_clock_ipc_arguments_invalid");
  try {
    const parsed = requestSchema.safeParse(args[0]);
    if (!parsed.success || Buffer.byteLength(JSON.stringify(parsed.data)) > 65536) return fail("private_clock_ipc_request_invalid");
    return structuredClone(parsed.data);
  } catch { return fail("private_clock_ipc_request_invalid"); }
};

/** Main-only boundary. Window/frame/session objects and runtime admission come
 * from native main. The renderer supplies only the existing read-only request.
 * The owner's host must separately verify artifact/account/policy/installation. */
export function createPrivateClockIpcHandlers<S extends object>(input: {
  mainSender: () => Sender<S> | undefined;
  isTrustedUrl: (url: string) => boolean;
  runtimeAdmitted: () => boolean;
  owner: () => Pick<PrivateEnvironmentDesktopOwner<S>, "prepare" | "observe" | "recoverObservation" | "stop">;
  permission?: {
    inspect: (session: S) => Promise<unknown>;
    grant: (session: S, installationRef: string) => Promise<unknown>;
    revoke: () => void;
  };
}) {
  const handle = async <T>(event: Event<S>, action: (session: S) => Promise<T>): Promise<T> => {
    try {
      if (event.sender !== input.mainSender() || event.sender.isDestroyed() ||
          !event.senderFrame || event.senderFrame !== event.sender.mainFrame || !input.isTrustedUrl(event.senderFrame.url))
        return fail("private_clock_ipc_sender_rejected");
      return await action(event.sender.session);
    } catch (error) {
      const typed = error instanceof PrivateDesktopOwnerError || error instanceof EnvironmentClockError || error instanceof PrivateRuntimeArtifactError;
      const code = typed && /^(?:clock|private_clock|private_environment|private_runtime)_[a-z0-9_]{1,120}$/.test(error.code)
        ? error.code : "private_clock_ipc_failed";
      throw new Error(code); // Electron may serialize this message; never expose raw errors.
    }
  };
  const admit = () => { if (!input.runtimeAdmitted()) fail("private_runtime_not_qualified"); };
  const noArgs = (args: unknown[]) => { if (args.length) fail("private_clock_ipc_arguments_invalid"); };
  return {
    permissionState: (event: Event<S>, ...args: unknown[]) => handle(event, session => {
      noArgs(args); admit();
      if (!input.permission) return fail("private_clock_permission_unavailable");
      return input.permission.inspect(session);
    }),
    grantPermission: (event: Event<S>, ...args: unknown[]) => handle(event, session => {
      admit();
      if (args.length !== 1 || typeof args[0] !== "string" || !/^environment_installation:[a-f0-9-]{36}$/.test(args[0]))
        return fail("private_clock_ipc_arguments_invalid");
      if (!input.permission) return fail("private_clock_permission_unavailable");
      return input.permission.grant(session, args[0]);
    }),
    revokePermission: (event: Event<S>, ...args: unknown[]) => handle(event, async session => {
      noArgs(args);
      if (!input.permission) return fail("private_clock_permission_unavailable");
      try { input.permission.revoke(); } finally { await input.owner().stop(session); }
      return { revoked: true };
    }),
    prepare: (event: Event<S>, ...args: unknown[]) => handle(event, session => {
      noArgs(args); admit(); return input.owner().prepare(session);
    }),
    observe: (event: Event<S>, ...args: unknown[]) => handle(event, session => {
      const request = parseRequest(args); admit(); return input.owner().observe(session, request);
    }),
    history: (event: Event<S>, ...args: unknown[]) => handle(event, session => {
      if (!args.length) { admit(); return input.owner().recoverObservation(session); }
      const request = parseRequest(args); admit(); return input.owner().recoverObservation(session, request);
    }),
    stop: (event: Event<S>, ...args: unknown[]) => handle(event, session => {
      noArgs(args); return input.owner().stop(session);
    }),
  };
}
