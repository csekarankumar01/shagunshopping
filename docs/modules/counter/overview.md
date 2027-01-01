# counter: overview

Small module: its two APIs are described here in full.

## What it does
Bills walk-in customers from the same stock as the website. **Screen:** `/owner/counter`.

## Business requirements
- Scan a barcode or type a name, choose how the customer paid, and save the bill.
- Units held for an online buyer cannot be sold at the counter.
- Pressing the button twice saves one bill.
- Prices come from the server.

## Features
| Feature | Status | Evidence |
|---|---|---|
| Save a bill and take the stock | Working | Browser test, `orders.int-spec.ts` |
| Refuse held units | Working | `orders.int-spec.ts` |
| A repeated request saves one bill | Working | Observed; no automated test |
| Recent bills | Working | Observed |

**Not built:** cancelling or returning a bill (the owner can only [adjust stock](../inventory/stock-list-and-adjustment.md), and the sale stays in the totals), discounts, GST bills, customer names. UPI and card are only labels: the shop takes the money on its own machine.

## Database tables
| Table | Read | Changed |
|---|---|---|
| `counter_sales` | Recent bills, repeat check | One row added per bill |
| `counter_sale_items` | Recent bills | One row added per item, with name and price copied |
| `products`, `variants` | Names and prices, through catalog | Never |
| `stock_levels`, `stock_movements` | | Lowered and recorded, through inventory |

Examples are real replies, recorded on 2027-01-01 from this code running on the test database with made-up data. Codes and session tokens are replaced with placeholders.

## Finding an item
The screen searches with `GET /api/v1/owner/stock?q=...`, described in [stock list](../inventory/stock-list-and-adjustment.md).

## POST /api/v1/owner/counter-sales
Saves a bill. Owner only.

| Field | Rule |
|---|---|
| `items` | 1 to 50 lines, each a `variantId` and a `qty` of 1 to 100 |
| `paymentMode` | `cash`, `upi` or `card` |
| `idempotencyKey` | 8 to 64 characters, new for each bill |

Request (as the owner):

```http
POST /api/v1/owner/counter-sales
Cookie: sid=<session-token>
Content-Type: application/json

{
  "items": [
    { "variantId": "c5cc51cc-0fef-42bd-ab72-170dfaf9d43c", "qty": 2 }
  ],
  "paymentMode": "upi",
  "idempotencyKey": "00000000-0000-4000-8000-000000000007"
}
```

Response `201`:

```json
{
  "id": "930f94a8-1580-40ca-884c-02d34f4dfeb2",
  "number": 1,
  "total": 60000,
  "paymentMode": "upi",
  "idempotencyKey": "00000000-0000-4000-8000-000000000007",
  "createdAt": "2027-01-01T11:58:34.917Z"
}
```

**Logic**
1. If the key was used before, return that bill and change nothing.
2. Join repeated lines of the same item.
3. Price the items, save the bill and its lines, and take the stock, all in one transaction.

| Status | Message | When |
|---|---|---|
| 409 | Not enough free stock of Gentle Wash (100 ml). Some may be held for online orders. | Not enough free stock |
| 400 | Unknown item | No such item |

A product hidden from the website can still be billed here (observed).

**Tables:** adds to `counter_sales`, `counter_sale_items`, `stock_movements`; updates `stock_levels`; reads `products`, `variants`.

## GET /api/v1/owner/counter-sales
The latest 30 bills with their lines, newest first. Owner only.

Request (as the owner):

```http
GET /api/v1/owner/counter-sales
Cookie: sid=<session-token>
```

Response `200`:

```json
[
  {
    "id": "930f94a8-1580-40ca-884c-02d34f4dfeb2",
    "number": 1,
    "total": 60000,
    "paymentMode": "upi",
    "idempotencyKey": "00000000-0000-4000-8000-000000000007",
    "createdAt": "2027-01-01T11:58:34.917Z",
    "items": [
      {
        "id": "df103d63-7055-4a24-b153-2ddf685d959e",
        "saleId": "930f94a8-1580-40ca-884c-02d34f4dfeb2",
        "variantId": "c5cc51cc-0fef-42bd-ab72-170dfaf9d43c",
        "name": "Gentle Wash",
        "label": "100 ml",
        "price": 30000,
        "qty": 2
      }
    ]
  }
]
```

**Tables:** reads `counter_sales`, `counter_sale_items`.
