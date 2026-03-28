export type RetryOptions = {
  maxAttempts: number;
  baseDelayMs: number;
  maxDelayMs?: number;
  /** If false, the error is rethrown immediately (no further attempts). Default: always retry. */
  isRetryable?: (error: unknown) => boolean;
  /** Called before each retry after a failure (attempt is 1-based for the call that failed) */
  onRetry?: (info: { attempt: number; error: unknown; delayMs: number }) => void;
};

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function backoffDelay(attempt: number, baseDelayMs: number, maxDelayMs: number): number {
  const exp = Math.min(maxDelayMs, baseDelayMs * 2 ** (attempt - 1));
  return exp;
}

/**
 * Executes `fn` until it succeeds or `maxAttempts` is reached.
 * Uses exponential backoff between attempts.
 */
export async function withRetry<T>(fn: () => Promise<T>, options: RetryOptions): Promise<T> {
  const { maxAttempts, baseDelayMs, maxDelayMs = 30_000, onRetry, isRetryable = () => true } = options;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (attempt >= maxAttempts || !isRetryable(error)) break;
      const delayMs = backoffDelay(attempt, baseDelayMs, maxDelayMs);
      onRetry?.({ attempt, error, delayMs });
      await sleep(delayMs);
    }
  }

  throw lastError;
}
