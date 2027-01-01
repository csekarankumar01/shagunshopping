# Product management

**Screens:** `/owner/products`, `/owner/products/new`, `/owner/products/[id]`. **Tables:** `products`, `variants`, `stock_levels`, `stock_movements`. Owner only.

Examples are real replies, recorded on 2027-01-01 from this code running on the test database with made-up data. Codes and session tokens are replaced with placeholders.

## GET /api/v1/owner/products
Every product, newest first, hidden ones too. Same card as the shop list, plus `active`.

Request (as the owner):

```http
GET /api/v1/owner/products
Cookie: sid=<session-token>
```

Response `200`:

```json
[
  {
    "id": "f34ebc4b-a39f-46d6-9d75-259415049a2f",
    "slug": "demo-brand-gentle-wash-6efd",
    "name": "Gentle Wash",
    "brand": "Demo Brand",
    "category": "Skincare",
    "size": "50 g",
    "image": "https://example.com/a.jpg",
    "hoverImage": "https://example.com/b.jpg",
    "price": 30000,
    "mrp": 35000,
    "shades": [],
    "variantId": "c5cc51cc-0fef-42bd-ab72-170dfaf9d43c",
    "available": 4,
    "active": true
  },
  {
    "id": "d190b3c9-1fd7-42b8-b051-935606bbbfdc",
    "slug": "demo-brand-daily-sunscreen-113f",
    "name": "Daily Sunscreen",
    "brand": "Demo Brand",
    "category": "Skincare",
    "size": "50 g",
    "image": "https://example.com/a.jpg",
    "hoverImage": "https://example.com/b.jpg",
    "price": 47900,
    "mrp": 59900,
    "shades": [],
    "variantId": "52d06531-b3af-44ca-96f6-2ba06ed20083",
    "available": 10,
    "active": true
  }
]
```

**Tables:** reads `products`, `variants`, `stock_levels`.

## GET /api/v1/owner/products/:id
Everything needed to fill the edit form. Removed variants are left out.

Request (as the owner):

```http
GET /api/v1/owner/products/d190b3c9-1fd7-42b8-b051-935606bbbfdc
Cookie: sid=<session-token>
```

Response `200`:

```json
{
  "id": "d190b3c9-1fd7-42b8-b051-935606bbbfdc",
  "slug": "demo-brand-daily-sunscreen-113f",
  "name": "Daily Sunscreen",
  "brand": "Demo Brand",
  "category": "Skincare",
  "description": "Light daily sunscreen.",
  "skinTypes": ["Oily"],
  "images": ["https://example.com/a.jpg", "https://example.com/b.jpg"],
  "size": "50 g",
  "ingredients": "Zinc oxide",
  "howToUse": "Apply before going out.",
  "featured": true,
  "active": true,
  "createdAt": "2027-01-01T11:58:34.565Z",
  "variants": [
    {
      "id": "52d06531-b3af-44ca-96f6-2ba06ed20083",
      "productId": "d190b3c9-1fd7-42b8-b051-935606bbbfdc",
      "label": "50 g",
      "shadeHex": null,
      "barcode": "8900000000011",
      "mrp": 59900,
      "price": 47900,
      "active": true,
      "position": 0
    }
  ]
}
```
| Status | Message | When |
|---|---|---|
| 404 | Product not found | No such product |

**Tables:** reads `products`, `variants`.

## POST /api/v1/owner/products
| Field | Rule |
|---|---|
| `name`, `brand` | Required, up to 140 and 60 characters |
| `category` | Skincare, Haircare, Makeup, Body Care, Fragrance or Wellness |
| `description`, `ingredients`, `howToUse`, `size` | Optional, up to 4000, 2000, 2000 and 40 characters |
| `featured`, `active` | Optional; default false and true |
| `skinTypes` | Any of Oily, Dry, Combination, Sensitive, Normal |
| `images` | Up to 8 links starting `https://` or `/`; the first is the main photo |
| `variants` | 1 to 20 |
| `variants[].label` | Required, up to 40 characters |
| `variants[].mrp`, `price` | Whole paise, above 0; MRP at most 10000000 (₹1,00,000); price not above MRP |
| `variants[].barcode`, `shadeHex` | Optional; barcode up to 40 characters, shade like `#C2185B` |
| `variants[].openingStock` | Optional, 0 to 100000, used only for a new variant |
| `variants[].id` | Only when editing |

Request (as the owner):

```http
POST /api/v1/owner/products
Cookie: sid=<session-token>
Content-Type: application/json

{
  "name": "Daily Sunscreen",
  "brand": "Demo Brand",
  "category": "Skincare",
  "description": "Light daily sunscreen.",
  "size": "50 g",
  "ingredients": "Zinc oxide",
  "howToUse": "Apply before going out.",
  "featured": true,
  "skinTypes": ["Oily"],
  "images": ["https://example.com/a.jpg", "https://example.com/b.jpg"],
  "variants": [
    {
      "label": "50 g",
      "mrp": 59900,
      "price": 49900,
      "barcode": "8900000000011",
      "openingStock": 10
    }
  ]
}
```

Response `201`:

```json
{
  "id": "d190b3c9-1fd7-42b8-b051-935606bbbfdc",
  "slug": "demo-brand-daily-sunscreen-113f",
  "name": "Daily Sunscreen",
  "brand": "Demo Brand",
  "category": "Skincare",
  "description": "Light daily sunscreen.",
  "skinTypes": ["Oily"],
  "images": ["https://example.com/a.jpg", "https://example.com/b.jpg"],
  "size": "50 g",
  "ingredients": "Zinc oxide",
  "howToUse": "Apply before going out.",
  "featured": true,
  "active": true,
  "createdAt": "2027-01-01T11:58:34.565Z",
  "variants": [
    {
      "id": "52d06531-b3af-44ca-96f6-2ba06ed20083",
      "productId": "d190b3c9-1fd7-42b8-b051-935606bbbfdc",
      "label": "50 g",
      "shadeHex": null,
      "barcode": "8900000000011",
      "mrp": 59900,
      "price": 49900,
      "active": true,
      "position": 0
    }
  ]
}
```

**Logic:** in one transaction, save the product with a slug made from brand, name and a short random ending, then each variant, its stock row and an "Opening stock" record.

| Status | Message | When |
|---|---|---|
| 400 | variants.0.price: Price cannot be above MRP | Price above MRP |
| 409 | Another item already uses one of those barcodes | Barcode already in use |

**Tables:** adds to all four.

## PUT /api/v1/owner/products/:id
Replaces the whole product. Send every field: one left out goes back to its default, and a variant left out is removed from sale.

Request (as the owner):

```http
PUT /api/v1/owner/products/d190b3c9-1fd7-42b8-b051-935606bbbfdc
Cookie: sid=<session-token>
Content-Type: application/json

{
  "name": "Daily Sunscreen",
  "brand": "Demo Brand",
  "category": "Skincare",
  "description": "Light daily sunscreen.",
  "size": "50 g",
  "ingredients": "Zinc oxide",
  "howToUse": "Apply before going out.",
  "featured": true,
  "skinTypes": ["Oily"],
  "images": ["https://example.com/a.jpg", "https://example.com/b.jpg"],
  "variants": [
    {
      "id": "52d06531-b3af-44ca-96f6-2ba06ed20083",
      "label": "50 g",
      "mrp": 59900,
      "price": 47900,
      "barcode": "8900000000011"
    }
  ]
}
```

Response `200`, shortened:

```json
{
  "id": "d190b3c9-1fd7-42b8-b051-935606bbbfdc",
  "slug": "demo-brand-daily-sunscreen-113f",
  "name": "Daily Sunscreen",
  "active": true,
  "variants": [
    {
      "id": "52d06531-b3af-44ca-96f6-2ba06ed20083",
      "productId": "d190b3c9-1fd7-42b8-b051-935606bbbfdc",
      "label": "50 g",
      "shadeHex": null,
      "barcode": "8900000000011",
      "mrp": 59900,
      "price": 47900,
      "active": true,
      "position": 0
    }
  ]
}
```

**Logic**
1. Update the product. The slug stays, so links keep working.
2. A variant with a known `id` is updated. One without an `id` is added with its opening stock.
3. A variant left out is hidden and loses its barcode. Its row stays for old orders.
4. Stock of an existing variant is never changed here; use [stock adjustment](../inventory/stock-list-and-adjustment.md).

Errors are as for POST, plus 404 "Product not found".

**Tables:** updates `products` and `variants`; adds to `variants`, `stock_levels` and `stock_movements` for new variants.
