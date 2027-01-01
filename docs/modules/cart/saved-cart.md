# Saved cart

**Screens:** the bag drawer, `/cart`, `/checkout`. **Tables:** `cart_items` (changed); `products`, `variants`, `stock_levels`, `stock_holds` (read). Needs sign-in.

Examples are real replies, recorded on 2027-01-01 from this code running on the test database with made-up data. Codes and session tokens are replaced with placeholders.

## GET /api/v1/cart
Request (signed in):

```http
GET /api/v1/cart
Cookie: sid=<session-token>
```

Response `200`:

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
      "available": 15
    },
    {
      "variantId": "c5cc51cc-0fef-42bd-ab72-170dfaf9d43c",
      "label": "100 ml",
      "price": 30000,
      "mrp": 35000,
      "name": "Gentle Wash",
      "brand": "Demo Brand",
      "slug": "demo-brand-gentle-wash-6efd",
      "image": "https://example.com/a.jpg",
      "qty": 1,
      "available": 4
    }
  ],
  "itemsTotal": 125800,
  "deliveryFee": 0,
  "total": 125800,
  "codDeliveryFee": 4900,
  "codTotal": 130700,
  "codAllowed": true,
  "freeDelivery": { "online": 119900, "cod": 149900 }
}
```

**Logic:** read the saved lines and price them. Lines the shop no longer sells are deleted, or they would block checkout unseen. Units held by this person's own unfinished order count as available to them.

| Status | Message | When |
|---|---|---|
| 401 | Please sign in | Not signed in |

**Tables:** reads all five; may delete from `cart_items`.

## PUT /api/v1/cart
Sets the quantity of one item, and returns the whole cart. `qty` is the new total, 0 to 10, not an amount to add. 0 removes the item.

Request (signed in):

```http
PUT /api/v1/cart
Cookie: sid=<session-token>
Content-Type: application/json

{ "variantId": "52d06531-b3af-44ca-96f6-2ba06ed20083", "qty": 2 }
```

Response `200`, shortened:

```json
{ "itemsTotal": 95800, "deliveryFee": 4900, "total": 100700, "codAllowed": true }
```
| Status | Message | When |
|---|---|---|
| 400 | qty: Too big: expected number to be <=10 | Quantity outside 0 to 10 |
| 400 | That item is no longer sold | Unknown or hidden item |

**Logic:** the item must be on sale. Stock is not checked here: the cart shows `available`, and the order does the real check.

**Tables:** adds to, updates or deletes from `cart_items`.

## How the bill is worked out
| Field | Meaning |
|---|---|
| `itemsTotal` | Price times quantity, added up |
| `deliveryFee`, `total` | If paid online |
| `codDeliveryFee`, `codTotal` | If paid on delivery |
| `codAllowed` | False when items come to more than ₹2,500 |
| `freeDelivery` | The two free-delivery limits, for the progress bar |

Between ₹1,199 and ₹1,498 delivery is free online but ₹49 on COD.
