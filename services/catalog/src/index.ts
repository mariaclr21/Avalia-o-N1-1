import express from "express";
import type { Product } from "@mercadinho/shared";

const PORT = Number(process.env.PORT ?? 3001);

const products: Product[] = [
  { id: "p1", name: "Pão francês (6 un.)", priceCents: 800, imageEmoji: "🥖" },
  { id: "p2", name: "Leite integral 1L", priceCents: 450, imageEmoji: "🥛" },
  { id: "p3", name: "Café 500g", priceCents: 2200, imageEmoji: "☕" },
  { id: "p4", name: "Banana (kg)", priceCents: 600, imageEmoji: "🍌" },
  { id: "p5", name: "Água 1,5L", priceCents: 350, imageEmoji: "💧" },
];

const app = express();
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "catalog" });
});

app.get("/products", (_req, res) => {
  res.json({ products });
});

app.listen(PORT, () => {
  console.log(`[catalog] http://localhost:${PORT}`);
});
