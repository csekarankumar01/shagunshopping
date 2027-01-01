# Cancel and order again

**Screen:** `/orders/[id]`. Needs sign-in.

Examples are real replies, recorded on 2027-01-01 from this code running on the test database with made-up data. Codes and session tokens are replaced with placeholders.

## POST /api/v1/orders/:id/cancel
Customers cancel their own order, before it ships.

Request (signed in):

```http
POST /api/v1/orders/68db35f2-da57-4d36-a8a7-0bd8dbcbf455/cancel
Cookie: sid=<session-token>
```

Response `201`:

```json
{}
```

The order just after, because it was paid online (shortened):

Response `200`, shortened:

```json
{ "number": 1, "status": "cancelled", "paymentStatus": "refund_pending", "total": 100700 }
```

And after the refund went through, in the test gateway:

Response `200`, shortened:

```json
{ "number": 1, "status": "cancelled", "paymentStatus": "refunded", "total": 100700 }
```

**Logic**
1. Lock the order, so a payment or expiry cannot change it at the same moment.
2. Allow it only from `pending_payment`, `placed` or `packed`.
3. Free the held stock, or put sold stock back on the shelf.
4. If it was paid, mark the refund as waiting; [background work](background-work.md) sends it.
5. Queue the "is cancelled" email.

| Status | Message | When |
|---|---|---|
| 409 | This order can no longer be cancelled | Already shipped, delivered, closed or cancelled |
| 404 | Order not found | Someone else's order |

**Tables:** updates `orders`, `stock_levels`, and `stock_holds` if unpaid; adds to `stock_movements` if the stock had been sold, and to `outbox`; reads `order_items` and `users`.

## POST /api/v1/orders/:id/reorder
Puts an old order's items in the cart. It does not place an order.

Request (signed in):

```http
POST /api/v1/orders/68db35f2-da57-4d36-a8a7-0bd8dbcbf455/reorder
Cookie: sid=<session-token>
```

Response `201`:

```json
{
  "items": [
    {
      "variantId": "52d06531-b3af-44ca-96f6-2ba06ed20083",
      "label": "50 g",
      "price": 47900,
      "mrp": 59900,
      "name": "Daily Sunscreen",
      "brand": "Demo Brand",
      "slug": "demo-brand-daily-sunscreen-113f",
      "image": "https://example.com/a.jpg",
      "qty": 2,
      "available": 13
    }
  ],
  "itemsTotal": 95800,
  "deliveryFee": 4900,
  "total": 100700,
  "codDeliveryFee": 4900,
  "codTotal": 100700,
  "codAllowed": true,
  "freeDelivery": { "online": 119900, "cod": 149900 }
}
```

**Logic:** the items are merged as in the [visitor cart](../cart/visitor-cart.md): larger quantity wins, and items no longer sold are skipped. Today's prices apply. 404 for someone else's order.

**Tables:** reads `orders`, `order_items`, `products`, `variants`, `stock_levels` and `stock_holds`; adds to and updates `cart_items`.
