/**
 * Shared resilient fetch helper with per-attempt timeout and retry backoff
 * for upstream APIs under transient network/5xx conditions.
 */
export async function fetchWithRetry(
  url: string,
  init: RequestInit & { next?: { revalidate?: number } } = {},
  options: { retries?: number; timeoutMs?: number; retryDelayMs?: number } = {}
): Promise<Response> {
  const retries = options.retries ?? 2;
  const timeoutMs = options.timeoutMs ?? 8000;
  const retryDelayMs = options.retryDelayMs ?? 300;

  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        ...init,
        signal: AbortSignal.timeout(timeoutMs),
      });

      // Retry only on transient server/rate-limit errors
      if (res.ok || (res.status < 500 && res.status !== 429) || attempt === retries) {
        return res;
      }

      lastError = new Error(`HTTP ${res.status}`);
    } catch (err) {
      lastError = err;
      if (attempt === retries) throw err;
    }

    await new Promise((r) => setTimeout(r, retryDelayMs * (attempt + 1)));
  }

  throw lastError instanceof Error ? lastError : new Error("Fetch failed");
}
