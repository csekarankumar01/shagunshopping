# catalog

**Tables:** `products`, `variants` (a size or shade; price and MRP in paise).
**Endpoints:** `/products`, `/products/facets`, `/products/:slug`, `/owner/products`, `/owner/stock`, `/owner/uploads`, `/uploads/:name`.

- Search tolerates typing mistakes (trigram word similarity).
- Removing a variant hides it, so old orders keep their history.
- Uploads are accepted by file content (JPG, PNG, WebP; 3 MB) and renamed.

- A product keeps a list of photo links (first is the main one), plus size, ingredients, how to use and a "trending" flag. The seed loads `database/catalog.json`.
- A product card carries `image` and `hoverImage` (the second photo, or null).
