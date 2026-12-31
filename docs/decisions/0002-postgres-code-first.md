# 0002: Postgres in Docker, code-first migrations

**Status:** accepted

**Decision:** tables are defined in TypeScript, migrations are generated from them and reviewed before running. No stored procedures. Database constraints are used to protect data.

**Why:** orders and stock are related data that need transactions; Docker gives the same database on any machine.

**Open:** which ORM.
