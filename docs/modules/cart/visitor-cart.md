# Visitor cart

Before sign-in, the cart lives in the browser (`localStorage`, key `shagun-cart`): only item ids and quantities. **Tables:** `cart_items` (merge only); `products`, `variants`, `stock_levels`, `stock_holds` (read).

Examples are real replies, recorded on 2027-01-01 from this code running on the test database with made-up data. Codes and session tokens are replaced with placeholders.

## POST /api/v1/cart/preview
Prices a visitor's cart. Public; saves nothing. `items` holds up to 50 lines, each with a `variantId` and a `qty` from 1 to 10.

Request:

```http
POST /api/v1/cart/preview
Content-Type: application/json

{
  "items": [
    { "variantId": "52d06531-b3af-44ca-96f6-2ba06ed20083", "qty": 2 }
  ]
}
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

**Logic:** the same pricing as the [saved cart](saved-cart.md#how-the-bill-is-worked-out). Items no longer sold are left out. 400 if a line breaks the rules.

**Tables:** reads `products`, `variants`, `stock_levels`.

## POST /api/v1/cart/merge
Adds the visitor's cart to the saved one just after sign-in. Needs sign-in. Here the saved cart already holds 2 of the first item:

Request (signed in):

```http
POST /api/v1/cart/merge
Cookie: sid=<session-token>
Content-Type: application/json

{
  "items": [
    { "variantId": "52d06531-b3af-44ca-96f6-2ba06ed20083", "qty": 1 },
    { "variantId": "c5cc51cc-0fef-42bd-ab72-170dfaf9d43c", "qty": 1 }
  ]
}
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

**Logic:** for each item the **larger** quantity wins, so signing in twice never doubles the cart. Items no longer sold are skipped. The website then empties the browser's copy.

**Tables:** reads, adds to and updates `cart_items`.
