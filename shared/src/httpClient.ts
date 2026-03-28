import { withRetry, type RetryOptions } from "./retry.js";
import { TimeoutError, withTimeout, type WithTimeoutOptions } from "./timeout.js";

export type FetchJsonResilienceOptions = {
  timeout: WithTimeoutOptions;
  retry?: RetryOptions;
};

export type FetchJsonResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; body: string };

function httpErrorStatus(e: unknown): number | undefined {
  return (e as { status?: number })?.status;
}

function isTransientHttpError(e: unknown): boolean {
  const s = httpErrorStatus(e);
  if (s === undefined) return true;
  return s >= 500 || s === 408 || s === 429;
}

/**
 * Performs a JSON request with a hard timeout on each attempt.
 * Optional retry re-runs transient failures (5xx, 408, 429, network/timeouts).
 */
export async function fetchJsonWithResilience<T>(
  url: string,
  init: RequestInit | undefined,
  options: FetchJsonResilienceOptions,
): Promise<FetchJsonResult<T>> {
  const { timeout, retry } = options;

  const attemptOnce = async (): Promise<FetchJsonResult<T>> => {
    const response = await withTimeout(fetch(url, init), timeout);
    const text = await response.text();
    if (!response.ok) {
      const err = new Error(`HTTP ${response.status}: ${text.slice(0, 200)}`) as Error & {
        status?: number;
      };
      err.status = response.status;
      throw err;
    }
    try {
      return { ok: true, data: JSON.parse(text) as T };
    } catch {
      throw new Error(`Invalid JSON from ${url}`);
    }
  };

  try {
    if (!retry) {
      return await attemptOnce();
    }

    const mergedRetry: RetryOptions = {
      ...retry,
      isRetryable: (error) =>
        isTransientHttpError(error) && (retry.isRetryable?.(error) ?? true),
    };

    return await withRetry(attemptOnce, mergedRetry);
  } catch (e) {
    if (e instanceof TimeoutError) {
      return { ok: false, status: 408, body: e.message };
    }
    const status = httpErrorStatus(e);
    if (typeof status === "number") {
      const body = e instanceof Error ? e.message : String(e);
      return { ok: false, status, body };
    }
    throw e;
  }
}
