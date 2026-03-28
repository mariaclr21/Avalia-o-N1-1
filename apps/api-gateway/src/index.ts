import cors from "cors";
import express from "express";
import { buildProductList } from "./products.js";

const PORT = Number(process.env.PORT ?? 3000);
const orderUrl = process.env.ORDER_URL ?? "http://localhost:3002";

const app = express();
app.use(cors({ origin: true }));
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "api-gateway" });
});

app.get("/api/products", async (_req, res) => {
  try {
    const result = await buildProductList();
    res.json(result);
  } catch (e) {
    const message = e instanceof Error ? e.message : "error";
    res.status(500).json({ error: "products_failed", message });
  }
});

app.post("/api/checkout", async (req, res) => {
  const r = await fetch(`${orderUrl}/orders`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(req.body),
  });
  const text = await r.text();
  res.status(r.status);
  res.type("json").send(text);
});

app.listen(PORT, () => {
  console.log(`[api-gateway] http://localhost:${PORT}`);
});
