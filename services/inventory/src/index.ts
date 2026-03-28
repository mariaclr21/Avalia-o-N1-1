import express from "express";

const PORT = Number(process.env.PORT ?? 3004);

/** Estoque em memória para demo */
const stock = new Map<string, number>([
  ["p1", 40],
  ["p2", 25],
  ["p3", 12],
  ["p4", 30],
  ["p5", 50],
]);

const app = express();
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "inventory" });
});

app.get("/stock/:productId", async (req, res) => {
  const delayHeader = req.headers["x-simulate-delay-ms"];
  const delayMs =
    typeof delayHeader === "string"
      ? Number(delayHeader)
      : Number(req.query.delayMs ?? 0);

  if (Number.isFinite(delayMs) && delayMs > 0) {
    await new Promise((r) => setTimeout(r, delayMs));
  }

  const productId = req.params.productId;
  const available = stock.get(productId);
  if (available === undefined) {
    return res.status(404).json({ error: "unknown_product" });
  }
  return res.json({ productId, available });
});

export type ApplyOrderBody = {
  orderId: string;
  items: { productId: string; quantity: number }[];
};

app.post("/internal/apply-order", (req, res) => {
  const body = req.body as ApplyOrderBody;
  for (const line of body.items) {
    const cur = stock.get(line.productId);
    if (cur === undefined) {
      return res.status(400).json({ error: "unknown_product", productId: line.productId });
    }
    if (cur < line.quantity) {
      return res.status(409).json({ error: "insufficient_stock", productId: line.productId });
    }
  }
  for (const line of body.items) {
    stock.set(line.productId, stock.get(line.productId)! - line.quantity);
  }
  return res.json({ ok: true, orderId: body.orderId });
});

app.listen(PORT, () => {
  console.log(`[inventory] http://localhost:${PORT}`);
});
