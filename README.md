# ShagunShopping v2

A fresh build: one system for a cosmetics shop's counter and website, sharing the same stock.

**Stage:** foundation. The website, API and database are connected; no business features yet.

## Run it locally

You need Node 24 and Docker.

```bash
npm install
cp .env.example .env
npm run services:up     # Postgres (shagun_db, port 5433) and a test inbox
npm run db:migrate
npm run dev
```

| What | Address |
|---|---|
| Website | http://localhost:3000 |
| API health | http://localhost:4000/api/v1/health |
| API documentation | http://localhost:4000/api/docs |
| Test inbox | http://localhost:8025 |

## Checks

```bash
npm run lint && npm run typecheck
npm test                  # unit tests
npm run test:int          # tests against real Postgres
npx playwright install chromium   # once
npm run test:e2e          # browser test, on the test database; stop `npm run dev` first
```

Start with the [documentation index](docs/README.md), then the [high-level design](docs/hld/system-overview.md) and [folder structure](docs/guides/folder-structure.md).
