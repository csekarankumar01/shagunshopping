# Folder structure

```
shagunshopping/
├── backend/              NestJS API
│   ├── src/
│   │   ├── modules/      one folder per business area
│   │   ├── common/       shared technical code
│   │   ├── config/       settings
│   │   └── database/     schema and migrations
│   └── test/             shared test setup
├── frontend/             Next.js website
│   └── src/              app, features, components, lib
├── packages/shared/      types and validation used by frontend and backend
├── tests/                e2e and load tests
├── infra/docker/         local services
└── docs/                 product, hld, lld, decisions, guides
```

`modules/health/` is technical rather than a business area: it reports whether the API and database are up.

## Inside an API module

```
inventory/
├── inventory.module.ts
├── inventory.controller.ts        HTTP endpoints
├── inventory.service.ts           business rules, public to other modules
├── inventory.service.spec.ts      unit test
├── inventory.repository.ts        database access
├── inventory.repository.int-spec.ts
└── dto/                           request and response shapes
```

Files are added when they are needed, never as empty placeholders.
