# health: overview

Small module: its two APIs are described here in full.

## What it does
Says whether the API and its database are running.

## Business requirements
- The hosting service can tell whether the API is alive.
- Anyone checking a problem can tell an API fault from a database fault.
- Frequent checks must not wake the free database.

## Features
| Feature | Status | Evidence |
|---|---|---|
| Alive check, without the database | Working | `health.int-spec.ts` |
| Full check, with the database | Working | `health.int-spec.ts`; also observed on the local server |

## Database tables
None. The full check only asks the database to answer.

Examples are real replies, recorded on 2027-01-01 from this code running on the test database with made-up data. Codes and session tokens are replaced with placeholders.

## GET /api/v1/health/live
Public. Used by Render and the keep-awake job.

Request:

```http
GET /api/v1/health/live
```

Response `200`:

```json
{ "status": "ok" }
```

**Logic:** always answers, without touching the database.

## GET /api/v1/health
Public. Used by the `/status` page. Do not point a frequent monitor at it.

Request:

```http
GET /api/v1/health
```

Response `200`:

```json
{ "status": "ok", "database": "up" }
```

When the database does not answer, the reply is 503 (from `health.int-spec.ts`):

```json
{ "status": "error", "database": "down" }
```
