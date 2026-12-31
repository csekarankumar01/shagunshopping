# 0001: TypeScript with NestJS and Next.js

**Status:** accepted

**Decision:** one repository, a NestJS API and a Next.js website, all in TypeScript. The API is a single application split into modules.

**Why:** one language and shared types; NestJS enforces module boundaries and an API-only design.

**Considered:** Next.js alone (weaker API boundary); Python with FastAPI (two languages); Kafka and Kubernetes (not justified at this scale).

**Cost:** two applications to run and deploy.
