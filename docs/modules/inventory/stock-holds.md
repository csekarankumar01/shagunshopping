# Holding, selling and returning stock

This feature has **no API of its own**. Orders, payments and the counter call it inside their own database transaction, so stock and order change together or not at all.

**Tables:** `stock_levels`, `stock_holds`, `stock_movements`.

## What changes when
| Event | `on_hand` | `held` | Hold row | Movement recorded |
|---|---|---|---|---|
| Online order started | | up | added as `held` | |
| Payment succeeds | down | down | `sold` | Online sale |
| Payment fails, or the order is unpaid when its time runs out | | down | `released` | |
| COD order placed | down | | | Online sale |
| Counter sale | down | | | Counter sale |
| Unpaid order cancelled | | down | `released` | |
| Placed or packed order cancelled | up | | | Order cancelled |
| Shipped parcel comes back | up | | | Parcel returned |
| Owner adjusts stock | up or down | | | The note |
| New variant added | set | | | Opening stock |

## Observed example
15 on the shelf, then an online order for 2:

```json
[
  { "on_hand": 15, "held": 2 }
]
```

After the payment succeeded:

```json
[
  { "on_hand": 13, "held": 0 }
]
```

## Rules
- **Check and change are one step.** The database lowers the count only where `on_hand - held` is enough, so two buyers cannot both get the last unit.
- **All or nothing.** If one item has run out, no item of that order is taken.
- **Fixed order.** Items are always handled in the same order, so two orders never wait on each other for ever.
- **A hold is used once.** Payment and expiry cannot both act on it.
- Who started a hold (`holder_id`) is kept, so a customer who goes back and checks out again is not blocked by their own earlier order.

When stock is short the caller answers 409 and names the item. See [checkout](../orders/checkout.md) and [counter](../counter/overview.md).
