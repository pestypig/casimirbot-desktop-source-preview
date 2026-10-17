import { handleSystemClockLease } from "@casimirbot/environment-connector-kit/examples/system-clock";
import { helixEnvironmentConnectorProbeRequestSchema } from "@casimirbot/environment-connector-kit";

// One bounded observation, then exit. The native parent owns the lease token,
// device credential, transport and authorization; none enter this process.
let input = Buffer.alloc(0);
const deadline = setTimeout(() => process.exit(2), 5000);
process.stdin.on("data", (chunk: Buffer) => {
  if (input.length + chunk.length > 64 * 1024) process.exit(2);
  input = Buffer.concat([input, chunk]);
});
process.stdin.on("end", () => {
  try {
    const request = helixEnvironmentConnectorProbeRequestSchema.parse(JSON.parse(input.toString("utf8")));
    // The reviewed SDK handler consumes only these two fields. This projection
    // deliberately excludes the parent-held lease/token fields of ConnectorLease.
    const lease = { capability_id: request.capability_id, capability_request: request } as Parameters<typeof handleSystemClockLease>[0];
    const result = handleSystemClockLease(lease);
    process.stdout.write(JSON.stringify(result) + "\n", () => process.exit(0));
  } catch { process.stderr.write("clock_request_invalid\n", () => process.exit(2)); }
  finally { clearTimeout(deadline); }
});
