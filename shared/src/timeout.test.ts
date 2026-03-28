import { describe, expect, it } from "vitest";
import { TimeoutError, withTimeout } from "./timeout.js";

describe("withTimeout", () => {
  it("rejects with TimeoutError when the work exceeds the limit", async () => {
    const slow = new Promise<string>((resolve) => {
      setTimeout(() => resolve("late"), 500);
    });

    await expect(withTimeout(slow, { timeoutMs: 20 })).rejects.toBeInstanceOf(TimeoutError);
  });

  it("resolves when work finishes in time", async () => {
    const fast = Promise.resolve("done");
    await expect(withTimeout(fast, { timeoutMs: 100 })).resolves.toBe("done");
  });
});
