# Cho Viet

A multi-vendor marketplace for Vietnam. Buyers pay once for items from several shops, and the platform splits the order, tracks the money for each shop and pays them out.

**Status:** in design. No runnable code yet.

![System architecture](docs/diagrams/01-architecture.png)

## Planned scope

- **Checkout:** one payment, one order per shop, stock reservations that cannot oversell
- **Payments:** idempotent webhooks, reconciliation, a double-entry ledger for escrow, fees and payouts
- **Flash sales:** Redis admission gate in front of a PostgreSQL source of truth
- **Search:** Vietnamese search with and without diacritics, hybrid keyword and semantic ranking
- **AI:** a shopping assistant with a fixed evaluation set, and an MCP server for sellers
- **Apps:** buyer web, seller and admin console, mobile app

## Tech stack

TypeScript, Next.js, NestJS, Expo, PostgreSQL, Prisma, Redis, BullMQ, Meilisearch, Socket.IO, Docker

## Design

- [UI prototype in Figma](https://www.figma.com/design/R3lUn0jqvKvFM5DEiQ49S9)
- [Diagrams](docs/diagrams)

Payments run against provider sandboxes only. No real money is handled.
