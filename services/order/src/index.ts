import express from "express";
import { randomUUID } from "node:crypto";
import type { CartLine } from "@mercadinho/shared";
import { publishOrderConfirmed } from "./queue.js";
import { chargeOrder } from "./paymentClient.js";

const PORT = Number(process.env.PORT ?? 3002);

const app = express();
app.use(express.json());

export type CreateOrderBody = {
  items: (CartLine & { unitPriceCents: number })[];
};

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "order" });
});

app.post("/orders", async (req, res) => {
  const body = req.body as CreateOrderBody;
  if (!body?.items?.length) {
    return res.status(400).json({ error: "empty_cart" });
  }

  const orderId = `ord_${randomUUID()}`;
  const amountCents = body.items.reduce((sum, l) => sum + l.unitPriceCents * l.quantity, 0);

  try {
    const payment = await chargeOrder(orderId, amountCents);
    const payload = {
      orderId,
      items: body.items.map(({ productId, quantity }) => ({ productId, quantity })),
      paidAt: new Date().toISOString(),
      paymentId: payment.paymentId,
    };
    await publishOrderConfirmed(payload);
    return res.status(201).json({
      orderId,
      status: "paid",
      paymentId: payment.paymentId,
      amountCents,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "order_failed";
    return res.status(502).json({ error: "checkout_failed", message });
  }
});

app.listen(PORT, () => {
  console.log(`[order] http://localhost:${PORT}`);
});
