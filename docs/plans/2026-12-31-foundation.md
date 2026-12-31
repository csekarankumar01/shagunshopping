# Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A runnable, tested skeleton: the website shows whether the API and database are up.

**Architecture:** npm workspaces with `backend/` (NestJS), `frontend/` (Next.js) and `packages/shared/`. Postgres and a test inbox run in Docker. No business features.

**Tech Stack:** Node 24, TypeScript ~6.0, NestJS 12 (ESM), Next.js 16, React 19, Drizzle ORM 0.45 with drizzle-kit 0.31, pg 8, zod 4, nestjs-pino 5, @nestjs/swagger 12, Vitest 5, supertest 7, Playwright 1.66, Postgres 17.

**Spec:** `docs/hld/system-overview.md`, with `docs/guides/engineering-rules.md` and `docs/guides/folder-structure.md`.

## Global Constraints
- TDD: see each test fail before writing the code.
- The website reaches data only through the API.
- No stored procedures. Schema changes only through migrations.
- Unit tests are `*.spec.ts` beside the code; real-Postgres tests are `*.int-spec.ts`.
- Containers are named `shagun_db` and `shagun_mail`. Never stop, change or remove any other container or volume.
- Ports, bound to 127.0.0.1: website 3000, API 4000, Postgres **5433**, SMTP 1025, inbox 8025.
- Secrets live in `.env` (ignored by git); `.env.example` lists every variable.
- Nothing is pushed or deployed.

## Review Focus
1. Database stopped while the API runs: health answers 503 and the process stays up. (Task 5)
2. Missing or malformed setting: startup fails and names the variable. (Task 3)
3. Tests pointed at the development database: they refuse to run. (Task 4)
4. Unexpected server error: the reply contains no internal details. (Task 5)
5. API unreachable from the website: the page says so instead of crashing. (Task 6)

---

### Task 1: Repository, workspaces and shared package

**Files:**
- Create: `package.json`, `tsconfig.base.json`, `eslint.config.mjs`, `.prettierrc`, `.nvmrc`
- Create: `packages/shared/{package.json,tsconfig.json,src/index.ts,src/health.ts}`
- Test: `packages/shared/src/health.spec.ts`

**Interfaces:**
- Produces: package `@shagun/shared` exporting `healthSchema` and `type Health = { status: 'ok' | 'error'; database: 'up' | 'down' }`.
- Root scripts: `build`, `lint`, `typecheck`, `test`, `test:int`, `test:e2e`, `dev`, `services:up`, `services:down`, `db:migrate`.

- [ ] **Step 1:** `git init -b main`. Create the root `package.json` (`private`, `"type": "module"`, workspaces `["backend","frontend","packages/*","tests/e2e"]`), strict `tsconfig.base.json` and `.nvmrc` containing `24`. Add workspaces as their tasks create them.
- [ ] **Step 2:** Write the failing test:

```ts
it('accepts a healthy reply', () =>
  expect(healthSchema.parse({ status: 'ok', database: 'up' })).toEqual({ status: 'ok', database: 'up' }));
it('rejects an unknown state', () =>
  expect(healthSchema.safeParse({ status: 'ok', database: 'maybe' }).success).toBe(false));
```

- [ ] **Step 3:** Run `npm test -w @shagun/shared`. Expected: FAIL, `healthSchema` not found.
- [ ] **Step 4:** Implement `healthSchema` in `health.ts` and export it from `index.ts`.
- [ ] **Step 5:** Run `npm test -w @shagun/shared`, `npm run typecheck` and `npm run lint`. Expected: all pass.
- [ ] **Step 6:** `git add -A && git commit -m "chore: set up workspaces and shared package"` (first check `git status` shows no `.env` or `node_modules`).

### Task 2: Docker services

**Files:**
- Create: `infra/docker/compose.yaml`, `infra/docker/init/01-create-test-db.sql`, `.env.example`
- Modify: `package.json` (service scripts)

**Interfaces:**
- Produces: `DATABASE_URL=postgres://shagun:shagun_local@127.0.0.1:5433/shagun`, `TEST_DATABASE_URL=...:5433/shagun_test`.

- [ ] **Step 1:** Write `compose.yaml` with project `name: shagunshop`; service `db` (`postgres:17`, `container_name: shagun_db`, named volume `shagun_db_data`, `pg_isready` healthcheck, init folder mounted); service `mail` (`axllent/mailpit`, `container_name: shagun_mail`). The init script runs `CREATE DATABASE shagun_test;`.
- [ ] **Step 2:** Add `services:up` (`docker compose -f infra/docker/compose.yaml up -d --wait`) and `services:down` (same file, `down`, without `-v`).
- [ ] **Step 3:** Copy `.env.example` to `.env`, run `npm run services:up`.
- [ ] **Step 4:** Run `docker exec shagun_db psql -U shagun -d shagun -Atc "select datname from pg_database where datname like 'shagun%' order by 1"`. Expected: `shagun` and `shagun_test`.
- [ ] **Step 5:** Commit `chore: add local Postgres and mail containers`.

### Task 3: Backend skeleton and settings

**Files:**
- Create: `backend/{package.json,tsconfig.json,nest-cli.json,vitest.config.ts}`
- Create: `backend/src/config/load-config.ts`
- Test: `backend/src/config/load-config.spec.ts`

**Interfaces:**
- Produces: `loadConfig(env: NodeJS.ProcessEnv): AppConfig`, where `AppConfig = { nodeEnv: 'development'|'test'|'production'; port: number; databaseUrl: string; frontendOrigin: string }`.

- [ ] **Step 1:** Set up the ESM package. Vitest has two projects, `unit` (`src/**/*.spec.ts`) and `int` (`src/**/*.int-spec.ts`, no file parallelism), using `unplugin-swc` so decorator metadata works.
- [ ] **Step 2:** Write failing tests:

```ts
const valid = { DATABASE_URL: 'postgres://u:p@127.0.0.1:5433/shagun', FRONTEND_ORIGIN: 'http://localhost:3000' };
it('applies defaults', () => expect(loadConfig(valid)).toMatchObject({ port: 4000, nodeEnv: 'development' }));
it('names a missing variable', () => expect(() => loadConfig({ ...valid, DATABASE_URL: undefined })).toThrow('DATABASE_URL'));
it('rejects a bad port', () => expect(() => loadConfig({ ...valid, PORT: 'abc' })).toThrow('PORT'));
```

- [ ] **Step 3:** Run `npm test -w backend`. Expected: FAIL, module not found.
- [ ] **Step 4:** Implement `loadConfig` with a zod schema.
- [ ] **Step 5:** Run `npm test -w backend`. Expected: 3 pass.
- [ ] **Step 6:** Commit `feat(backend): validate settings`.

### Task 4: Database connection and migrations

**Files:**
- Create: `backend/drizzle.config.ts`, `backend/src/database/{database.ts,database.module.ts,migrate.ts}`
- Create: `backend/src/database/schema/index.ts` (empty export; tables arrive with modules)
- Create: `backend/src/database/migrations/` (generated), `backend/test/test-database.ts`
- Test: `backend/test/test-database.spec.ts`, `backend/src/database/database.int-spec.ts`

**Interfaces:**
- Consumes: `loadConfig`.
- Produces: `createDatabase(url: string): Database` where `Database = { db; ping(): Promise<boolean>; close(): Promise<void> }`; injection token `DATABASE`; `runMigrations(url: string): Promise<void>`; `testDatabaseUrl(env?: NodeJS.ProcessEnv): string`.

- [ ] **Step 1:** Include `test/**/*.spec.ts` in the unit project. Write failing tests:

```ts
it('refuses a database not ending in _test', () =>
  expect(() => testDatabaseUrl({ TEST_DATABASE_URL: 'postgres://u:p@127.0.0.1:5433/shagun' })).toThrow('_test'));
```

```ts
it('reaches Postgres', async () => expect(await database.ping()).toBe(true));
it('reports false when unreachable', async () =>
  expect(await createDatabase('postgres://u:p@127.0.0.1:1/x_test').ping()).toBe(false));
it('can migrate twice', async () => {
  await runMigrations(testDatabaseUrl());
  await expect(runMigrations(testDatabaseUrl())).resolves.toBeUndefined();
});
it('has trigram search enabled', async () => { /* select from pg_extension: one row where extname = 'pg_trgm' */ });
```

- [ ] **Step 2:** Run `npm test -w backend` and `npm run test:int -w backend`. Expected: FAIL, functions not found.
- [ ] **Step 3:** Implement. `ping` gives up after 2 seconds; the pool must have an `error` listener so a stopped database cannot crash the process.
- [ ] **Step 4:** `npx drizzle-kit generate --custom --name enable_pg_trgm`, and put `CREATE EXTENSION IF NOT EXISTS pg_trgm;` in the file.
- [ ] **Step 5:** Run both test commands, then `npm run db:migrate`. Expected: all pass; migration applies.
- [ ] **Step 6:** Commit `feat(backend): add database connection and migrations`.

### Task 5: API basics and health check

**Files:**
- Create: `backend/src/{main.ts,app.module.ts,configure-app.ts}`
- Create: `backend/src/common/{request-id.ts,all-exceptions.filter.ts}`, `backend/src/modules/health/{health.module.ts,health.controller.ts}`
- Modify: `docs/guides/folder-structure.md` (mention `health`)
- Test: `backend/src/common/all-exceptions.filter.spec.ts`, `backend/src/common/request-id.spec.ts`, `backend/src/modules/health/health.int-spec.ts`

**Interfaces:**
- Consumes: `Health`, `DATABASE`, `loadConfig`.
- Produces: `configureApp(app: INestApplication, config: AppConfig): void` (used by `main.ts` and tests); `requestId(incoming: string | undefined): string`; `GET /api/v1/health`; API docs at `/api/docs` outside production; errors shaped `{ statusCode, message, requestId }`.

- [ ] **Step 1:** Write failing tests:
  - health, database up: 200, body `{ status: 'ok', database: 'up' }`, header `x-request-id` present.
  - health, `DATABASE` overridden so `ping` resolves false: 503, body `{ status: 'error', database: 'down' }`.
  - filter, `new Error('password=abc')`: status 500, message `Internal server error`, output does not contain `abc`.
  - filter, `NotFoundException('No such thing')`: status 404, message kept.
  - `requestId`: keeps `abc-123`; replaces `undefined`, a 65-character string and `a b` with a UUID.
- [ ] **Step 2:** Run both backend test commands. Expected: the new tests FAIL.
- [ ] **Step 3:** Implement. `configureApp` sets prefix `api/v1`, CORS for `frontendOrigin` only with credentials, the filter, shutdown hooks and Swagger. Logging is `nestjs-pino`, JSON, using `requestId`, with `authorization` and `cookie` headers redacted.
- [ ] **Step 4:** Run tests. Expected: all pass.
- [ ] **Step 5:** `npm run dev -w backend`, then: `curl -i localhost:4000/api/v1/health` (200); `docker stop shagun_db`, curl again (503, API still running); `docker start shagun_db`, curl again (200).
- [ ] **Step 6:** Commit `feat(backend): add health check, logging and error handling`.

### Task 6: Frontend status page

**Files:**
- Create: `frontend/{package.json,tsconfig.json,next.config.ts,vitest.config.ts}`, `frontend/src/app/{layout.tsx,page.tsx}`
- Create: `frontend/src/lib/api-url.ts`, `frontend/src/features/status/{get-system-status.ts,system-status.tsx}`
- Create: `tests/e2e/{package.json,playwright.config.ts,status.spec.ts}`
- Modify: `.env.example` (`NEXT_PUBLIC_API_URL=http://localhost:4000`)
- Test: `frontend/src/features/status/get-system-status.spec.ts`

**Interfaces:**
- Consumes: `healthSchema`, the health endpoint.
- Produces: `getSystemStatus(apiUrl: string, fetcher?: typeof fetch): Promise<'online'|'degraded'|'offline'>`.

- [ ] **Step 1:** Write failing tests with a fake `fetcher`: a 200 healthy body gives `online`; a 503 database-down body gives `degraded`; a rejected fetch gives `offline`; an HTML body gives `offline`.
- [ ] **Step 2:** Run `npm test -w frontend`. Expected: FAIL.
- [ ] **Step 3:** Implement the function (no caching, 3-second timeout) and a plain page showing `System online`, `System degraded` or `System offline`. No visual design yet; that is its own phase.
- [ ] **Step 4:** Run `npm test -w frontend`. Expected: 4 pass.
- [ ] **Step 5:** Write `status.spec.ts` asserting `System online` is visible; Playwright starts both apps. Run `npx playwright install chromium`, then `npm run test:e2e`. Expected: PASS.
- [ ] **Step 6:** Commit `feat(frontend): show system status`.

### Task 7: CI and getting started

**Files:**
- Create: `.github/workflows/ci.yml`
- Modify: `README.md`, `docs/README.md`, `docs/hld/system-overview.md`

- [ ] **Step 1:** CI on push and pull request: Node 24, Postgres 17 service with `shagun_test`, then `npm ci`, `build`, `lint`, `typecheck`, `test`, `test:int`, `test:e2e`.
- [ ] **Step 2:** README: prerequisites and the commands from a fresh copy to a running app (`npm install`, `cp .env.example .env`, `npm run services:up`, `npm run db:migrate`, `npm run dev`).
- [ ] **Step 3:** Follow the README in a fresh clone in a temporary folder, stopping the dev apps first. Expected: the page shows `System online`.
- [ ] **Step 4:** Run `npm run build && npm run lint && npm run typecheck && npm test && npm run test:int && npm run test:e2e`. Expected: all pass. CI itself stays unverified until the repository is on GitHub.
- [ ] **Step 5:** Commit `docs: add setup guide and CI`.
