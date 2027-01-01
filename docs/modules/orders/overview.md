# orders: overview

## What it does
Turns a cart into an order and follows it until it is delivered, cancelled or returned. It also runs the background work for the whole shop.

## Business requirements
- Signed-in customers pay online or by cash on delivery (up to ₹2,500 of items).
- The server works out the total. Names, prices and the address are copied onto the order and never change later.
- A double click places one order.
- Customers can cancel until the parcel ships. Paid orders are then refunded.
- The owner moves orders forward one step at a time.
- Customers see only their own orders.

## Order status
```
pending_payment --> placed --> packed --> shipped --> delivered
   |        |          |         |           '------> returned
   |        '----------'---------'--> cancelled
   '--> expired --(late payment, stock still free)--> placed
```
COD orders start at `placed`. Payment is tracked apart: `unpaid`, `paid`, `refund_pending`, `refunded`.

## Features
| Feature | File | Status | Evidence |
|---|---|---|---|
| Checkout | [checkout.md](checkout.md) | Working | `orders.int-spec.ts`, `crossed.int-spec.ts`, browser test |
| My orders | [order-tracking.md](order-tracking.md) | Working | `orders.int-spec.ts`, browser test; lists observed |
| Cancel | [cancel-and-reorder.md](cancel-and-reorder.md) | Working | `orders.int-spec.ts` |
| Order again | [cancel-and-reorder.md](cancel-and-reorder.md) | Working | Observed; no automated test |
| Pack, ship, deliver, return | [order-fulfilment.md](order-fulfilment.md) | Working | `orders.int-spec.ts`, browser test (packing); tracking link and return observed |
| Expiry, refunds and email on a timer | [background-work.md](background-work.md) | Working | `sweeper.spec.ts`, `sweeper.int-spec.ts`, `outage.int-spec.ts` |

**Not built:** courier integration, GST invoices (the Invoice button prints the order page), returns requested by customers, partial cancellation, and an email to the owner about a new order (the owner checks the **Today** or **Orders** screen).

## Database tables
| Table | Read | Changed |
|---|---|---|
| `orders` | Every order screen and the background work | Added at checkout; status, payment and tracking are updated. Never deleted |
| `order_items` | With each order | Added at checkout |
| `users` | Name and email for messages | Never |
| `cart_items` | Checkout | Emptied through cart |
| `stock_levels`, `stock_holds`, `stock_movements` | | Through inventory |
| `outbox` | | An email is added for each customer message, through notifications |
