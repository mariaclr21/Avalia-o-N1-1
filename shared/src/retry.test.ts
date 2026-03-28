import { describe, expect, it, vi } from "vitest";
import { withRetry } from "./retry.js";

describe("withRetry", () => {
  it("fails twice then succeeds on the third attempt", async () => {
    let calls = 0;
    const fn = vi.fn(async () => {
      calls += 1;
      if (calls < 3) throw new Error("temporary");
      return "ok";
    });

    const onRetry = vi.fn();

    const result = await withRetry(fn, {
      maxAttempts: 5,
      baseDelayMs: 1,
      onRetry,
    });

    expect(result).toBe("ok");
    expect(fn).toHaveBeenCalledTimes(3);
    expect(onRetry).toHaveBeenCalledTimes(2);
  });

  it("stops retrying when isRetryable returns false", async () => {
    const fn = vi.fn(async () => {
      const err = new Error("nope") as Error & { status?: number };
      err.status = 400;
      throw err;
    });

    await expect(
      withRetry(fn, {
        maxAttempts: 5,
        baseDelayMs: 1,
        isRetryable: (e) => (e as { status?: number }).status !== 400,
      }),
    ).rejects.toThrow("nope");

    expect(fn).toHaveBeenCalledTimes(1);
  });
});
