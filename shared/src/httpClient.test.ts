import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchJsonWithResilience } from "./httpClient.js";

describe("fetchJsonWithResilience (retry + timeout)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("retries when payment returns 503 and succeeds on a later attempt", async () => {
    let n = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        n += 1;
        if (n < 3) {
          return new Response(JSON.stringify({ error: "temporary" }), { status: 503 });
        }
        return new Response(JSON.stringify({ ok: true, paymentId: "p1" }), { status: 200 });
      }),
    );

    const result = await fetchJsonWithResilience<{ ok: boolean; paymentId: string }>(
      "http://payment.test/charge",
      { method: "POST" },
      {
        timeout: { timeoutMs: 2000 },
        retry: { maxAttempts: 5, baseDelayMs: 1 },
      },
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.paymentId).toBe("p1");
    }
    expect(n).toBe(3);
  });

  it("returns 408-style failure when the request exceeds the timeout", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        () =>
          new Promise<Response>(() => {
            /* never resolves */
          }),
      ),
    );

    const result = await fetchJsonWithResilience<{ x: number }>("http://slow.test/x", undefined, {
      timeout: { timeoutMs: 30 },
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.status).toBe(408);
    }
  });
});
