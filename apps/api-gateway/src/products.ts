import type { Product } from "@mercadinho/shared";
import { fetchJsonWithResilience, withFallback } from "@mercadinho/shared";

const catalogUrl = process.env.CATALOG_URL ?? "http://localhost:3001";
const inventoryUrl = process.env.INVENTORY_URL ?? "http://localhost:3004";
const inventoryTimeoutMs = Number(process.env.INVENTORY_HTTP_TIMEOUT_MS ?? 400);

export type ProductView = Product & {
  stockAvailable: number | null;
  stockNote?: string;
};

type CatalogResponse = { products: Product[] };
type StockResponse = { productId: string; available: number };

async function fetchCatalog(): Promise<Product[]> {
  const res = await fetchJsonWithResilience<CatalogResponse>(
    `${catalogUrl}/products`,
    undefined,
    { timeout: { timeoutMs: 2000 } },
  );
  if (!res.ok) {
    throw new Error(`catalog ${res.status}`);
  }
  return res.data.products;
}

async function fetchStock(productId: string): Promise<StockResponse | null> {
  const res = await fetchJsonWithResilience<StockResponse>(
    `${inventoryUrl}/stock/${encodeURIComponent(productId)}`,
    undefined,
    { timeout: { timeoutMs: inventoryTimeoutMs } },
  );
  if (!res.ok) {
    return null;
  }
  return res.data;
}

/**
 * Monta a vitrine: catálogo síncrono + estoque por item (com fallback seguro).
 */
export async function buildProductList(): Promise<{
  products: ProductView[];
  degraded: boolean;
  notes: string[];
}> {
  const notes: string[] = [];

  const products = await withFallback(
    async () => fetchCatalog(),
    async () => {
      notes.push("Catálogo temporariamente indisponível — exibindo lista mínima de demonstração.");
      return [
        {
          id: "p1",
          name: "Item de contingência",
          priceCents: 100,
          imageEmoji: "📦",
        },
      ] satisfies Product[];
    },
  );

  const views: ProductView[] = [];
  let degraded = notes.length > 0;

  for (const p of products) {
    const stock = await fetchStock(p.id);
    if (!stock) {
      degraded = true;
      views.push({
        ...p,
        stockAvailable: null,
        stockNote: "Estoque indisponível no momento",
      });
      continue;
    }
    views.push({
      ...p,
      stockAvailable: stock.available,
    });
  }

  return { products: views, degraded, notes };
}
