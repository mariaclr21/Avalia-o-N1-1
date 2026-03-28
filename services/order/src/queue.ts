import { Queue } from "bullmq";
import IORedis from "ioredis";
import type { OrderConfirmedPayload } from "@mercadinho/shared";

const connection = new IORedis(process.env.REDIS_URL ?? "redis://127.0.0.1:6379", {
  maxRetriesPerRequest: null,
});

export const orderEventsQueue = new Queue<OrderConfirmedPayload>("order-events", { connection });

export async function publishOrderConfirmed(payload: OrderConfirmedPayload): Promise<void> {
  await orderEventsQueue.add("order.confirmed", payload, {
    removeOnComplete: { age: 3600 },
    attempts: 3,
    backoff: { type: "exponential", delay: 500 },
  });
}
