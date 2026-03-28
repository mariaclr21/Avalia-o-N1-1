const base = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

export type ProductView = {
  id: string;
  name: string;
  priceCents: number;
  imageEmoji: string;
  stockAvailable: number | null;
  stockNote?: string;
};

export type ProductsResponse = {
  products: ProductView[];
  degraded: boolean;
  notes: string[];
};

export async function fetchProducts(): Promise<ProductsResponse> {
  const res = await fetch(`${base}/api/products`);
  if (!res.ok) {
    throw new Error("Não foi possível carregar os produtos.");
  }
  return res.json() as Promise<ProductsResponse>;
}

export type CheckoutLine = {
  productId: string;
  quantity: number;
  unitPriceCents: number;
};

export type CheckoutResponse = {
  orderId: string;
  status: string;
  paymentId: string;
  amountCents: number;
};

export async function checkout(items: CheckoutLine[]): Promise<CheckoutResponse> {
  const res = await fetch(`${base}/api/checkout`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ items }),
  });
  const data = (await res.json()) as CheckoutResponse & { error?: string; message?: string };
  if (!res.ok) {
    throw new Error(data.message ?? data.error ?? "Falha no checkout.");
  }
  return data;
}
