# reporting: overview

Small module: its one API is described here in full.

## What it does
Gives the owner today's picture. It only reads. **Screen:** `/owner` (Today).

## Business requirements
- Show online and counter sales for today, in India time.
- Show what needs doing: orders to pack, refunds in progress, items running low.
- Show the best sellers, website and counter together.

## Features
| Feature | Status | Evidence |
|---|---|---|
| Orders to pack, online sales today, low stock | Working | `orders.int-spec.ts` |
| Refunds, counter sales, best sellers | Working | Observed; no automated test |

**Not built:** date ranges, charts, downloads, profit.

## Database tables (all read only)
| Table | Used for |
|---|---|
| `orders` | Orders to pack, refunds, online sales |
| `counter_sales` | Counter sales |
| `stock_levels`, `variants`, `products` | Running low |
| `order_items`, `counter_sale_items` | Best sellers |

Examples are real replies, recorded on 2027-01-01 from this code running on the test database with made-up data. Codes and session tokens are replaced with placeholders.

## GET /api/v1/owner/dashboard
Owner only. Money is in paise.

Request (as the owner):

```http
GET /api/v1/owner/dashboard
Cookie: sid=<session-token>
```

Response `200`:

```json
{
  "toPack": 1,
  "refundsPending": 0,
  "onlineToday": 201400,
  "counterToday": 0,
  "lowStock": [
    {
      "variantId": "c5cc51cc-0fef-42bd-ab72-170dfaf9d43c",
      "name": "Gentle Wash",
      "label": "100 ml",
      "available": 4
    }
  ],
  "topSellers": [
    { "name": "Daily Sunscreen", "units": 4 }
  ]
}
```

**Logic**
| Field | How it is worked out |
|---|---|
| `toPack` | Orders with status `placed` |
| `refundsPending` | Orders with a refund waiting |
| `onlineToday` | Totals, with delivery, of orders made today, except unpaid, expired, cancelled and returned ones. COD orders count as soon as they are placed |
| `counterToday` | Counter bills made today |
| `lowStock` | Up to 20 items on sale with 5 or fewer free, lowest first |
| `topSellers` | Top 5 product names by units over 30 days; sizes are added together |

| Status | Message | When |
|---|---|---|
| 403 | Only the owner can do that | Signed in, but not the owner |
| 401 | Please sign in | Not signed in |
