// Aborting fetch alone cannot interrupt the Auth SDK's refresh backoff.
// Stop awaiting the result as well, without converting application errors to timeouts.
export async function withSupabaseDeadline<T>(
  check: (signal: AbortSignal) => Promise<T>
): Promise<T | undefined> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<undefined>((resolve) => {
    timer = setTimeout(() => {
      resolve(undefined);
      controller.abort();
    }, 4000);
  });
  try {
    return await Promise.race([check(controller.signal), deadline]);
  } finally {
    clearTimeout(timer);
  }
}
