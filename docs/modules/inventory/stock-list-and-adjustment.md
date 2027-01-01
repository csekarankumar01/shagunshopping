# Stock list and adjustment

**Screens:** `/owner/stock`; the list is also the counter's product search. **Tables:** `stock_levels`, `stock_movements` (changed); `variants`, `products` (read). Owner only. The endpoints sit in the catalog controller.

Examples are real replies, recorded on 2027-01-01 from this code running on the test database with made-up data. Codes and session tokens are replaced with placeholders.

## GET /api/v1/owner/stock
Up to 200 variants, by product name. `q` (optional) is an exact barcode or part of a name or brand.

Request (as the owner):

```http
GET /api/v1/owner/stock?q=8900000000011
Cookie: sid=<session-token>
```

Response `200`:

```json
[
  {
    "variantId": "52d06531-b3af-44ca-96f6-2ba06ed20083",
    "label": "50 g",
    "barcode": "8900000000011",
    "price": 47900,
    "name": "Daily Sunscreen",
    "brand": "Demo Brand",
    "productId": "d190b3c9-1fd7-42b8-b051-935606bbbfdc",
    "onHand": 15,
    "held": 2,
    "available": 13
  }
]
```

Here 2 of the 15 are held for an unpaid online order.

**Logic:** unlike the shop search, spelling must be right. Removed variants are left out; variants of hidden products are included.

**Tables:** reads `variants`, `products`, `stock_levels`.

## POST /api/v1/owner/stock/adjust
Adds or removes units.

| Field | Rule |
|---|---|
| `variantId` | Required |
| `delta` | Whole number, -100000 to 100000. `5` adds five, `-2` removes two |
| `note` | Optional, up to 120 characters, default "Adjustment" |

The screen sends "Stock received" or "Stock removed" as the note.

Request (as the owner):

```http
POST /api/v1/owner/stock/adjust
Cookie: sid=<session-token>
Content-Type: application/json

{ "variantId": "52d06531-b3af-44ca-96f6-2ba06ed20083", "delta": 5, "note": "Stock received" }
```

Response `201`:

```json
{}
```

**Logic:** in one transaction, change `on_hand` only if it stays at or above `held`, and record the movement.

| Status | Message | When |
|---|---|---|
| 409 | Stock cannot go below what is held for online orders | Would go below the held units, or below zero |
| 409 | Stock cannot go below what is held for online orders | No such variant (the message does not fit this case) |

**Tables:** updates `stock_levels`; adds to `stock_movements`.
