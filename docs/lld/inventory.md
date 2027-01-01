# inventory

**Tables:** `stock_levels` (`on_hand`, `held`), `stock_holds`, `stock_movements`.

- The only module that changes stock. Every call runs in the caller's transaction.
- Taking or holding is one guarded `UPDATE ... WHERE on_hand - held >= qty`, so it cannot oversell.
- Lines are processed in variant order to avoid deadlocks. A transaction that both frees and claims stock first calls `lock` on every row involved.
- A hold leaves `held` exactly once, so payment and expiry cannot both use it.

**Tests:** `orders.int-spec.ts`, `catalog.int-spec.ts`, `tests/load/last-units.mjs`.
