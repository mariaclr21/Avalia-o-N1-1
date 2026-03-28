# Resiliência — Retry, Timeout e Fallback

Esta seção descreve **onde** cada mecanismo foi aplicado, **por quê** e **como testar**.

Implementação principal em `shared/src` (`retry.ts`, `timeout.ts`, `httpClient.ts`, `fallback.ts`) e uso no **serviço de pedido** (pagamento) e no **BFF** (vitrine).

---

## Retry

**Onde:** `services/order/src/paymentClient.ts` usa `fetchJsonWithResilience` com `retry` configurável (`PAYMENT_RETRY_MAX_ATTEMPTS`, `PAYMENT_RETRY_BASE_DELAY_MS`). A lógica genérica está em `shared/src/retry.ts` e `shared/src/httpClient.ts` (repetição em falhas **transientes**: 5xx, 408, 429).

**Por quê:** o provedor de pagamento pode falhar temporariamente (ex.: 503). Retry com backoff evita falhar o checkout inteiro na primeira instabilidade.

**Como testar**

1. **Automatizado:** `npm test` — testes em `shared/src/retry.test.ts` e `shared/src/httpClient.test.ts` (503 nas primeiras tentativas, sucesso depois).
2. **Manual:** defina `PAYMENT_SIMULATE_FAIL_FIRST_N=2` ao subir o **pedido** e o **pagamento**. O pagamento falha duas vezes por `orderId` e o cliente HTTP reexecuta até aprovar (veja logs `[order] payment retry...`).

---

## Timeout

**Onde:**

- `fetchJsonWithResilience` envolve cada tentativa com `withTimeout` (`shared/src/timeout.ts`).
- Pedido → pagamento: `PAYMENT_HTTP_TIMEOUT_MS`.
- BFF → estoque (por produto): `INVENTORY_HTTP_TIMEOUT_MS`.

**Por quê:** chamadas lentas não devem segurar o checkout nem a vitrine indefinidamente; o timeout encerra a espera de forma controlada.

**Como testar**

1. **Automatizado:** `shared/src/timeout.test.ts` e `shared/src/httpClient.test.ts` (requisição que não completa a tempo → resultado `408`).
2. **Manual:** no serviço de **pagamento**, envie header `x-simulate-delay-ms: 8000` e reduza `PAYMENT_HTTP_TIMEOUT_MS` no pedido para forçar estouro (checkout deve falhar com mensagem clara).
3. **BFF:** `INVENTORY_HTTP_TIMEOUT_MS=40` com estoque lento — produtos aparecem com estoque “indisponível no momento” (ver `apps/api-gateway/src/products.ts`).

---

## Fallback

**Onde:**

- `shared/src/fallback.ts` — `withFallback` executa um caminho primário e, em erro, um caminho seguro.
- `apps/api-gateway/src/products.ts` — se o **catálogo** não responde, retorna uma **lista mínima** de demonstração e nota explicativa; se o **estoque** falhar ou estourar timeout, o item recebe `stockAvailable: null` e mensagem amigável **sem derrubar** a página.

**Por quê:** falha de serviço secundário não deve quebrar o fluxo inteiro; o usuário continua vendo uma vitrine utilizável (degradada).

**Como testar**

1. **Automatizado:** `shared/src/fallback.test.ts` e `apps/api-gateway/src/products.test.ts` (catálogo 500 → lista mínima; estoque lento → estoque indisponível).
2. **Manual:** pare o serviço de catálogo e recarregue a loja — deve aparecer aviso e item de contingência.

---

## Variáveis de ambiente (referência rápida)

| Variável | Padrão | Efeito |
| --- | --- | --- |
| `PAYMENT_HTTP_TIMEOUT_MS` | `3000` | Timeout por tentativa ao pagamento |
| `PAYMENT_RETRY_MAX_ATTEMPTS` | `5` | Máximo de tentativas (inclui a primeira) |
| `PAYMENT_RETRY_BASE_DELAY_MS` | `50` | Base do backoff exponencial entre tentativas |
| `PAYMENT_SIMULATE_FAIL_FIRST_N` | `0` | Enviado ao pagamento para simular falhas por pedido |
| `INVENTORY_HTTP_TIMEOUT_MS` | `400` | Timeout por produto na vitrine agregada |
