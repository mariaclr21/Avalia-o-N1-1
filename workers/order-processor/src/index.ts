import { Worker } from "bullmq";
import IORedis from "ioredis";
import type { OrderConfirmedPayload } from "@mercadinho/shared";

const inventoryUrl = process.env.INVENTORY_URL ?? "http://localhost:3004";

const connection = new IORedis(process.env.REDIS_URL ?? "redis://127.0.0.1:6379", {
  maxRetriesPerRequest: null,
});

new Worker<OrderConfirmedPayload>(
  "order-events",
  async (job) => {
    if (job.name !== "order.confirmed") {
      return;
    }
    const data = job.data;
    console.log(`[worker] processing ${data.orderId}`);

    const res = await fetch(`${inventoryUrl}/internal/apply-order`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        orderId: data.orderId,
        items: data.items,
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`inventory apply failed: ${res.status} ${text}`);
    }

    console.log(`[worker] estoque atualizado para ${data.orderId}`);
    console.log(`[worker] notificação: pedido ${data.orderId} concluído (demo)`);
  },
  { connection },
);

console.log("[worker] listening on queue order-events");
