# Cho Viet

A multi-vendor marketplace for Vietnam. Buyers pay once for items from several shops, and the platform splits the order, tracks the money for each shop and pays them out.

**Status:** early development. Accounts, shop onboarding and the product catalog work. Cart and checkout come next.

![System architecture](docs/diagrams/01-architecture.png)

## What works today

- **Accounts:** Argon2id passwords, 15-minute access tokens, single-use refresh tokens. Reusing a refresh token revokes the session.
- **Devices:** list signed-in devices and sign out any of them, effective immediately
- **Shops:** open a shop, then a moderator approves or rejects it with a reason
- **Catalog:** sellers list products with variants, prices, stock and photos. A moderator approves the exact version they read, and any later content edit goes back to review.
- **Stock:** changes are compare-and-set, so an edit never overwrites a newer quantity. A database constraint keeps reservations within stock.
- **Photos:** checked by content, resized and re-encoded to WebP, metadata removed
- **Browsing:** search with or without Vietnamese diacritics, category and price filters, cursor pagination
- **Access control:** platform and shop roles. Data that belongs to someone else returns 404.
- **Audit log:** append-only, enforced by a database trigger

## Planned scope

- **Checkout:** one payment, one order per shop, stock reservations that cannot oversell
- **Payments:** idempotent webhooks, reconciliation, a double-entry ledger for escrow, fees and payouts
- **Flash sales:** Redis admission gate in front of a PostgreSQL source of truth
- **Search:** typo tolerance, hybrid keyword and semantic ranking
- **AI:** a shopping assistant with a fixed evaluation set, and an MCP server for sellers
- **Apps:** buyer web, seller and admin console, mobile app

## Tech stack

**In use:** TypeScript, NestJS, Next.js, Tailwind CSS, PostgreSQL, Prisma, Zod, Vitest, Testcontainers, Turborepo, Docker

**Planned:** Redis, BullMQ, Meilisearch, pgvector, Socket.IO, Expo

## Run locally

Requires Node.js 22.18+, pnpm 10 and Docker.

```sh
pnpm install
cp .env.example .env    # then set AUTH_SECRET, e.g. openssl rand -hex 32
docker compose up -d --wait
pnpm build
pnpm db:migrate
pnpm db:seed
pnpm dev
```

| App | URL |
| --- | --- |
| Buyer web | http://localhost:3100 |
| Seller and admin console | http://localhost:3101 |
| API | http://localhost:4100 |

The seed creates `buyer@choviet.test`, `seller@choviet.test` and `admin@choviet.test`. Their password is `SEED_PASSWORD` in `.env`. It also adds three demo shops with products.

`pnpm test` runs the API tests against a real PostgreSQL started in Docker.

## Design

- [UI prototype in Figma](https://www.figma.com/design/R3lUn0jqvKvFM5DEiQ49S9)
- [Diagrams](docs/diagrams)

Payments run against provider sandboxes only. No real money is handled.
