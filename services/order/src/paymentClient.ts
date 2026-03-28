import { fetchJsonWithResilience } from "@mercadinho/shared";

export type ChargeResponse = {
  status: string;
  paymentId: string;
  orderId: string;
  amountCents: number;
};

const paymentUrl = process.env.PAYMENT_URL ?? "http://localhost:3003";
const timeoutMs = Number(process.env.PAYMENT_HTTP_TIMEOUT_MS ?? 3000);
const maxAttempts = Number(process.env.PAYMENT_RETRY_MAX_ATTEMPTS ?? 5);
const baseDelayMs = Number(process.env.PAYMENT_RETRY_BASE_DELAY_MS ?? 50);
const simulateFailFirstN = Number(process.env.PAYMENT_SIMULATE_FAIL_FIRST_N ?? 0);

export async function chargeOrder(orderId: string, amountCents: number): Promise<ChargeResponse> {
  const result = await fetchJsonWithResilience<ChargeResponse>(
    `${paymentUrl}/charge`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        orderId,
        amountCents,
        simulateFailFirstN: Number.isFinite(simulateFailFirstN) ? simulateFailFirstN : 0,
      }),
    },
    {
      timeout: { timeoutMs },
      retry: {
        maxAttempts,
        baseDelayMs,
        onRetry: ({ attempt }) => {
          console.warn(`[order] payment retry after attempt ${attempt}`);
        },
      },
    },
  );

  if (!result.ok) {
    throw new Error(`Pagamento indisponível (${result.status}): ${result.body}`);
  }

  return result.data;
}
