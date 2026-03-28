import { afterEach, describe, expect, it, vi } from "vitest";

describe("buildProductList (fallback)", () => {
  afterEach(() => {
    vi.resetModules();
    vi.unstubAllGlobals();
  });

  it("does not break when catalog is unavailable (lista mínima)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (String(url).includes("/products")) {
          return new Response("boom", { status: 500 });
        }
        return new Response(JSON.stringify({ productId: "p1", available: 9 }), { status: 200 });
      }),
    );

    vi.stubEnv("CATALOG_URL", "http://catalog.test");
    vi.stubEnv("INVENTORY_URL", "http://inventory.test");

    const { buildProductList } = await import("./products.js");
    const result = await buildProductList();

    expect(result.products.length).toBeGreaterThan(0);
    expect(result.degraded).toBe(true);
    expect(result.notes.some((n) => n.includes("Catálogo"))).toBe(true);
  });

  it("marks stock unavailable when inventory is too slow (timeout)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (String(url).includes("/products")) {
          return new Response(
            JSON.stringify({
              products: [{ id: "p1", name: "X", priceCents: 100, imageEmoji: "🧪" }],
            }),
            { status: 200 },
          );
        }
        if (String(url).includes("/stock/")) {
          await new Promise((r) => setTimeout(r, 2000));
          return new Response(JSON.stringify({ productId: "p1", available: 3 }), { status: 200 });
        }
        return new Response("not found", { status: 404 });
      }),
    );

    vi.stubEnv("CATALOG_URL", "http://catalog.test");
    vi.stubEnv("INVENTORY_URL", "http://inventory.test");
    vi.stubEnv("INVENTORY_HTTP_TIMEOUT_MS", "40");

    const { buildProductList } = await import("./products.js");
    const result = await buildProductList();

    const p1 = result.products.find((p) => p.id === "p1");
    expect(p1?.stockAvailable).toBeNull();
    expect(p1?.stockNote).toBeTruthy();
    expect(result.degraded).toBe(true);
  });
});
