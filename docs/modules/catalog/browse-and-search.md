# Browse and search

**Screens:** `/`, `/shop`, `/product/[slug]`, search and menus. **Tables:** `products`, `variants`, `stock_levels` (all read only). All public.

Examples are real replies, recorded on 2027-01-01 from this code running on the test database with made-up data. Codes and session tokens are replaced with placeholders.

## GET /api/v1/products
One page of 12 products.

| Query | Meaning |
|---|---|
| `q` | Search in name and brand, up to 80 characters |
| `category`, `brand`, `skin` | Exact match |
| `sort` | `new` (default), `price_asc`, `price_desc` |
| `featured` | `true` for the "Trending now" picks |
| `page` | 1 to 500, default 1 |

The misspelling here is deliberate:

Request:

```http
GET /api/v1/products?q=sunscren
```

Response `200`:

```json
{
  "products": [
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
      "available": 10
    }
  ],
  "total": 1,
  "pages": 1
}
```

- `price` and `mrp` belong to the cheapest variant. `available` adds up all variants.
- `hoverImage` is the second photo, or null.
- `variantId` is filled only when there is one variant, so the card can offer "Add". Otherwise it shows "Options".

**Logic**
1. Show only active products that match every filter.
2. Search accepts text found anywhere in the name or brand, or a close spelling (word similarity above 0.4).
3. With a search and no sort, the closest match comes first. Otherwise newest first.
4. Stock is read from inventory. A page past the end is an empty list, not an error.

| Status | Message | When |
|---|---|---|
| 400 | sort: Invalid option: expected one of "new", "price_asc", "price_desc" / page: Too small: expected number to be >=1 | A filter value is not allowed |

## GET /api/v1/products/facets
Choices for the menus and filters. Categories and skin types are fixed lists; brands come from active products.

Request:

```http
GET /api/v1/products/facets
```

Response `200`:

```json
{
  "categories": ["Skincare", "Haircare", "Makeup", "Body Care", "Fragrance", "Wellness"],
  "skinTypes": ["Oily", "Dry", "Combination", "Sensitive", "Normal"],
  "brands": ["Demo Brand"]
}
```

**Tables:** reads `products`.

## GET /api/v1/products/:slug
One product page. The slug is the readable name in the address.

Request:

```http
GET /api/v1/products/demo-brand-daily-sunscreen-113f
```

Response `200`:

```json
{
  "product": {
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
    "createdAt": "2027-01-01T11:58:34.565Z"
  },
  "variants": [
    {
      "id": "52d06531-b3af-44ca-96f6-2ba06ed20083",
      "label": "50 g",
      "shadeHex": null,
      "mrp": 59900,
      "price": 47900,
      "available": 10
    }
  ],
  "related": [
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
      "available": 4
    }
  ]
}
```

**Logic:** hidden products and variants are left out. `related` gives up to 4 active products in the same category, those sharing the most skin types first.

| Status | Message | When |
|---|---|---|
| 404 | Product not found | No such product, or it is hidden |
