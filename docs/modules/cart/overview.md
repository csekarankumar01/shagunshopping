# cart: overview

## What it does
Keeps what a customer plans to buy, prices it, and works out delivery.

## Business requirements
- Visitors can fill a cart without signing in, and keep it when they do.
- Prices and delivery are always worked out on the server. The browser never sends a price.
- A cart reserves nothing: stock is held only when an order starts.
- Delivery costs ₹49, free from ₹1,199 paid online and from ₹1,499 on cash on delivery.
- Cash on delivery is offered up to ₹2,500 of items.

These amounts are settings (`DELIVERY_FEE`, `FREE_DELIVERY_ABOVE`, `FREE_DELIVERY_ABOVE_COD`, `COD_LIMIT`), in paise.

## Features
| Feature | File | Status | Evidence |
|---|---|---|---|
| Saved cart | [saved-cart.md](saved-cart.md) | Working | `orders.int-spec.ts`, `payments.int-spec.ts` |
| Visitor cart and joining at sign-in | [visitor-cart.md](visitor-cart.md) | Working | Browser test, `guest-cart.spec.ts`; merging observed |
| Delivery charge and COD limit | [saved-cart.md](saved-cart.md#how-the-bill-is-worked-out) | Working | `pricing.spec.ts`, `orders.int-spec.ts` |

**Not built:** coupons.

## Database tables
| Table | Read | Changed |
|---|---|---|
| `cart_items` | Showing the cart, placing an order | One row per person and variant. Added, updated and deleted |
| `products`, `variants` | Names and prices, through catalog | Never |
| `stock_levels`, `stock_holds` | Units free to sell, through inventory | Never |

A COD order empties the cart when placed. An online order empties it only when paid.
