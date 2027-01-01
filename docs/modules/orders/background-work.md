# Background work

A timer inside the API (`sweeper.ts`). It has **no API of its own**. It never runs on its own in tests; they start it by hand.

## What each round does
1. **Closes unpaid orders** whose 10 minutes are over (up to 50). It first asks the gateway whether the payment arrived: if so the order is placed, if not the order becomes `expired` and the stock is freed.
2. **Sends refunds** waiting in `refund_pending` (up to 20). A failed one is counted and tried again.
3. **Sends queued emails** (up to 10). See [notifications](../notifications/overview.md).

If the gateway cannot answer for 30 minutes after expiry, the stock is freed but the order stays open, so a payment found later still counts.

## How often
| Situation | Next look |
|---|---|
| After any change through the API, and after starting | 3 seconds |
| Work is waiting | Every 3 seconds |
| Work still waiting 40 minutes after the last change | Every 15 minutes |
| Nothing waiting | Every hour |

The long rest lets the free database sleep.

**If the API stops**, this work stops too, and overdue work is done when it starts again. On free hosting the API sleeps when idle, so `keepalive.yml` on GitHub calls `/api/v1/health/live` every 10 minutes. That job was not checked for this document.

## Tables
| Table | Use |
|---|---|
| `orders` | Finds overdue orders and refunds; updates status, payment and `refund_attempts` |
| `order_items`, `users` | Read |
| `stock_levels`, `stock_holds`, `stock_movements` | Through inventory |
| `cart_items` | Emptied when a late payment places the order |
| `outbox` | Reads waiting emails, marks them sent, and adds refund messages |

**Evidence:** `sweeper.spec.ts` (timing), `sweeper.int-spec.ts`, `orders.int-spec.ts`, `outage.int-spec.ts`, `payments.int-spec.ts`.
