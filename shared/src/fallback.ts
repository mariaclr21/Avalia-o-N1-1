/**
 * Runs `primary`; on failure, returns `fallback` without throwing.
 */
export async function withFallback<T>(primary: () => Promise<T>, fallback: () => T | Promise<T>): Promise<T> {
  try {
    return await primary();
  } catch {
    return await fallback();
  }
}
