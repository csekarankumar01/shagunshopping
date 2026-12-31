# Engineering rules

1. **TDD:** failing test, then code to pass it, then clean up.
2. **Code-first:** schema in code, changes only through migrations.
3. **API only:** the website never accesses the database.
4. **No stored procedures.**
5. **Modules:** one folder per business area; modules use each other only through their public services.
6. **Docs:** module design is approved before its code.

## Naming
| Thing | Example |
|---|---|
| Folder and file | `inventory/`, `stock-hold.service.ts` |
| Unit test (beside the code) | `stock-hold.service.spec.ts` |
| Test with real Postgres | `stock-hold.int-spec.ts` |
| Class | `StockHoldService` |
| Function | `releaseExpiredHolds` |
| Table and column | `stock_holds`, `expires_at` |

## Layout
See [folder structure](folder-structure.md).
