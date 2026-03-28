# Mercadinho 24h — MVP (arquitetura híbrida)

Monorepo com **frontend** (Vite + React), **BFF**, **microserviços** em Node/TypeScript (Express) e **worker** consumindo fila **BullMQ** (Redis). Inclui **retry**, **timeout** e **fallback** implementados na biblioteca compartilhada e testes com **Vitest**.

## Pré-requisitos

- **Node.js 20+** e **npm**
- **Docker** (apenas para Redis: `docker compose`)

## Instalação

Na raiz do projeto:

```bash
npm install
```

O `postinstall` compila o pacote `@mercadinho/shared` (necessário para os demais pacotes importarem tipos e código compilado).

## Como executar (desenvolvimento)

1. Suba o Redis:

```bash
docker compose up -d redis
```

2. Na raiz, inicie todos os serviços e o frontend:

```bash
npm run dev
```

Serviços (padrão):

| Serviço | URL |
| --- | --- |
| API Gateway | http://localhost:3000 |
| Catálogo | http://localhost:3001 |
| Pedido | http://localhost:3002 |
| Pagamento | http://localhost:3003 |
| Estoque | http://localhost:3004 |
| Frontend | http://localhost:5173 |

Abra **http://localhost:5173**, adicione produtos ao carrinho e finalize a compra. A tela de sucesso aparece após o fluxo síncrono; o worker atualiza estoque de forma assíncrona (veja o terminal do processo `wrk`).

## Testes

```bash
npm test
```

Modo watch:

```bash
npm run test:watch
```

## Build (opcional)

```bash
npm run build
```

## Documentação

- [Visão da arquitetura](docs/ARCHITECTURE.md)
- [Resiliência (retry / timeout / fallback)](docs/RESILIENCE.md)

## Estrutura de pastas

```
apps/
  api-gateway/     # BFF
  frontend/        # Vite + React
services/
  catalog/
  order/
  payment/
  inventory/
workers/
  order-processor/ # Consumer BullMQ
shared/            # Tipos + resiliência HTTP
docs/
```

## Simulações úteis (demo)

- **Retry no pagamento:** exporte `PAYMENT_SIMULATE_FAIL_FIRST_N=2` no ambiente do serviço **order** (e opcionalmente reinicie o payment com `/__reset` entre demos).
- **Timeout:** use `x-simulate-delay-ms` no request de pagamento ou reduza `PAYMENT_HTTP_TIMEOUT_MS`.
- **Fallback na vitrine:** derrube o catálogo ou torne o estoque lento (`delayMs` no GET de estoque) e observe mensagens degradadas na UI.

## Licença

Uso educacional / demonstração (MVP).
