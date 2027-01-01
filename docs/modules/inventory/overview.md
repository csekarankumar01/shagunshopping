# inventory: overview

## What it does
Counts stock. It is the **only** module that changes stock, for the website and the counter alike.

## Business requirements
- The last unit must never be sold twice, online or at the counter.
- An online buyer gets 10 minutes to pay while the items are kept for them.
- Stock comes back when an order is cancelled, returned or not paid.
- Every change to the shelf count leaves a record.

## How stock is counted
| Number | Meaning |
|---|---|
| `on_hand` | On the shelf |
| `held` | On the shelf, kept for unpaid online orders |
| available | `on_hand - held`: what can be sold |

The database refuses any change that would break `0 <= held <= on_hand`.

## Features
| Feature | File | Status | Evidence |
|---|---|---|---|
| Stock list and adjustment | [stock-list-and-adjustment.md](stock-list-and-adjustment.md) | Working | `catalog.int-spec.ts`, browser test |
| Holding, selling and returning stock | [stock-holds.md](stock-holds.md) | Working | `orders.int-spec.ts`, `crossed.int-spec.ts`, `outage.int-spec.ts` |
| 500 buyers, 10 units | [stock-holds.md](stock-holds.md) | Recorded as passing in `README.md`; not run again for this document | `tests/load/last-units.mjs` |

**Not built:** a screen for stock history. The records are in `stock_movements` only.

**Before trusting live numbers:** opening counts were copied from a list, not counted on the shelf (`docs/guides/deploy.md`).

## Database tables
| Table | Read | Changed |
|---|---|---|
| `stock_levels` | Every price card, cart and order | One row per variant; numbers go up and down |
| `stock_holds` | Carts and payments | Added when an online order starts; `held` then becomes `sold` or `released` |
| `stock_movements` | | A row is added for each change to `on_hand`, with a reason and the order or bill id |
