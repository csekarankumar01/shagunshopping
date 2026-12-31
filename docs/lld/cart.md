# cart

**Table:** `cart_items`. **Endpoints:** `/cart`, `/cart/merge`, `/cart/preview` (public).

- A visitor's cart lives in the browser; it is priced by `preview` and merged at sign-in (the larger quantity wins).
- Prices, delivery fee and the COD limit are always worked out on the server. A cart holds no stock.
