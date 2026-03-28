import { describe, expect, it, vi } from "vitest";
import { withFallback } from "./fallback.js";

describe("withFallback", () => {
  it("returns fallback when primary throws (flow does not break)", async () => {
    const primary = vi.fn(async () => {
      throw new Error("catalog down");
    });
    const fallback = vi.fn(async () => ({ products: [] as string[], degraded: true }));

    const result = await withFallback(primary, fallback);

    expect(result.degraded).toBe(true);
    expect(result.products).toEqual([]);
    expect(fallback).toHaveBeenCalledTimes(1);
  });

  it("returns primary value when healthy", async () => {
    const result = await withFallback(
      async () => "live",
      async () => "backup",
    );
    expect(result).toBe("live");
  });
});
