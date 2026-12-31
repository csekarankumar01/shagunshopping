# cart

**Table:** `cart_items`. **Endpoints:** `/cart`, `/cart/merge`, `/cart/preview` (public).

- A visitor's cart lives in the browser; it is priced by `preview` and merged at sign-in (the larger quantity wins).
- Prices, delivery fee and the COD limit are always worked out on the server. A cart holds no stock.

## Delivery fee

₹49, free from ₹1,199 when paid online and from ₹1,499 on cash on delivery (`modules/cart/pricing.ts`). The cart reply carries both limits as `freeDelivery`, which draws the progress bar in the bag.
