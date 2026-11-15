export async function withPersonalMcpP1Deadline<T>(
  work: Promise<T>, timeoutMs: number,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([work, new Promise<T>((_resolve, reject) => {
      timer = setTimeout(() => reject(new Error("personal_mcp_p1_timeout")), timeoutMs);
    })]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
