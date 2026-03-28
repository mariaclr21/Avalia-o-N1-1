# Visão da arquitetura — Mercadinho 24h (MVP)

Este MVP simula um mercadinho com **compra síncrona** (resposta imediata ao cliente) e **pós-processamento assíncrono** (fila) para tarefas que podem ser desacopladas.

## Serviços

| Serviço | Pasta | Responsabilidade |
| --- | --- | --- |
| **API Gateway (BFF)** | `apps/api-gateway` | Orquestra leitura da vitrine, expõe `/api/*` ao frontend e encaminha checkout ao serviço de pedido. |
| **Catálogo** | `services/catalog` | Lista de produtos mockados (preço, nome). |
| **Pedido** | `services/order` | Cria pedido, cobra pagamento via HTTP e publica evento na fila após sucesso. |
| **Pagamento** | `services/payment` | Autorização simulada (`/charge`), com opções de demo para falha temporária e lentidão. |
| **Estoque** | `services/inventory` | Consulta de estoque e ajuste interno após confirmação do pedido. |
| **Worker** | `workers/order-processor` | Consome eventos `order.confirmed`, atualiza estoque e registra log de “notificação” (stdout). |

Infraestrutura local:

- **Redis** (Docker Compose) para a fila **BullMQ**.

## Chamadas síncronas (REST/RPC HTTP)

- **Frontend → BFF**: `GET /api/products`, `POST /api/checkout`.
- **BFF → Catálogo**: `GET /products` para montar a vitrine.
- **BFF → Estoque**: `GET /stock/:productId` por item (com **timeout** curto por chamada).
- **BFF → Pedido**: `POST /orders` no checkout.
- **Pedido → Pagamento**: `POST /charge` com **retry** e **timeout** (resiliência na camada de integração).

Essas operações precisam de resposta imediata para o usuário ou para compor uma tela única (vitrine + estoque).

## Fluxos assíncronos (mensageria / eventos)

1. Após pagamento aprovado, o **Pedido** publica o job `order.confirmed` na fila `order-events` (BullMQ).
2. O **Worker** processa o job, chama `POST /internal/apply-order` no **Estoque** e imprime uma notificação simulada no console.

Isso desacopla “confirmar pagamento” de “baixar estoque / auditoria / notificações”, típico em sistemas reais.

## Por que essas escolhas?

- **HTTP síncrono** entre serviços mantém o MVP simples de depurar e demonstrar no navegador.
- **Fila** com Redis/BullMQ é um padrão próximo de produção, ainda assim fácil de subir com um único container.
- **BFF** concentra agregação (catálogo + estoque) e **fallback** quando um serviço secundário falha, evitando tela em branco.
