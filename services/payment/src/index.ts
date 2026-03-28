import express from "express";

const PORT = Number(process.env.PORT ?? 3003);

/** Falhas simuladas por pedido (não interfere entre orderIds diferentes). */
const failCounts = new Map<string, number>();

const app = express();
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "payment" });
});

export type ChargeRequest = {
  orderId: string;
  amountCents: number;
  simulateFailFirstN?: number;
  simulateDelayMs?: number;
};

app.post("/charge", async (req, res) => {
  const body = req.body as ChargeRequest;
  const headerFails = req.headers["x-simulate-fail-first-n"];
  const headerDelay = req.headers["x-simulate-delay-ms"];
  const failFirstN =
    typeof headerFails === "string"
      ? Number(headerFails)
      : (body.simulateFailFirstN ?? 0);
  const delayMs =
    typeof headerDelay === "string" ? Number(headerDelay) : (body.simulateDelayMs ?? 0);

  if (Number.isFinite(delayMs) && delayMs > 0) {
    await new Promise((r) => setTimeout(r, delayMs));
  }

  const key = body.orderId;
  const prev = failCounts.get(key) ?? 0;

  if (Number.isFinite(failFirstN) && failFirstN > 0 && prev < failFirstN) {
    failCounts.set(key, prev + 1);
    return res.status(503).json({
      error: "temporary_unavailable",
      message: "Provedor de pagamento instável. Tente novamente.",
      attempt: prev + 1,
    });
  }

  failCounts.delete(key);
  const paymentId = `pay_${body.orderId}_${Date.now()}`;
  return res.status(200).json({
    status: "approved",
    paymentId,
    orderId: body.orderId,
    amountCents: body.amountCents,
  });
});

app.post("/__reset", (_req, res) => {
  failCounts.clear();
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`[payment] http://localhost:${PORT}`);
});
