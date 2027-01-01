# catalog: overview

## What it does
Holds what the shop sells: products, their sizes or shades (called **variants**), prices and photos. Visitors browse and search; the owner adds and edits.

## Business requirements
- Customers find products by category, brand, skin type or search, even with a typing mistake.
- The selling price can never be above MRP.
- Hiding a product or removing a size must not damage old orders.
- The owner manages products and photos without a developer.
- Uploaded files must really be images.

## Features
| Feature | File | Status | Evidence |
|---|---|---|---|
| List, search, filter, sort | [browse-and-search.md](browse-and-search.md) | Working | `catalog.int-spec.ts`; brand and price sort observed |
| Product page with related products | [browse-and-search.md](browse-and-search.md) | Working | `catalog.int-spec.ts`; related products observed |
| Add and edit products | [product-management.md](product-management.md) | Working | `catalog.int-spec.ts`, browser test (add) |
| Upload photos | [photo-upload.md](photo-upload.md) | Working on disk; Cloudinary tested only with a stand-in | `catalog.int-spec.ts`, `photo-store.spec.ts` |
| Stock screen (`/owner/stock`) | [../inventory/stock-list-and-adjustment.md](../inventory/stock-list-and-adjustment.md) | Working | `catalog.int-spec.ts`, browser test |

**Known gaps:** 4 Moxie products show no photo, and Makeup, Fragrance and Wellness have no products (both noted in `CLAUDE.md`). Product reviews are not built. Products cannot be deleted, only hidden.

## Database tables
| Table | Read | Changed |
|---|---|---|
| `products` | Every list, search and product page | Added and updated by the owner |
| `variants` | Prices, labels and barcodes, also for the cart, orders and counter | Added and updated by the owner. A removed variant gets `active = false` |
| `stock_levels` | Units free to sell, through inventory | A row is added with each new variant, through inventory |
| `stock_movements` | | "Opening stock" is recorded through inventory |

The database itself refuses a price of zero, a price above MRP and a repeated barcode. Money is in paise (49900 is ₹499).
