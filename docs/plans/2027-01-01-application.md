# Application build plan

**Spec:** `docs/hld/system-overview.md`. **Branch:** `app`.

The owner asked for the whole application to be built without per-module approval, to be reviewed end to end at the end. Module designs in `docs/lld/` are written alongside each module for that review.

## Order (each step is test-first and committed)
1. **identity**: register, email code, login, sessions, roles, owner setup script, addresses.
2. **catalog**: products and variants, images, typo-tolerant search, filters by category, brand, skin type and shade.
3. **inventory**: stock, holds, history; guarded updates; concurrency tests.
4. **cart**: saved cart, merge at login.
5. **orders + payments**: totals on the server, COD and online, test gateway and Razorpay adapter, expiry worker, refunds, order statuses.
6. **notifications**: queued emails.
7. **counter + reporting**: walk-in bills, owner dashboard.
8. **frontend**: new visual identity, shop, account, checkout, owner area.
9. **proof**: demo data, browser tests of full journeys, load test for the last units.

## Calls made
- Money is stored in paise. Delivery ₹49, free from ₹999; COD limit ₹2,500; all are settings.
- The test payment gateway is used unless Razorpay keys are set, and is refused in production.
- Demo products are invented, with generated artwork.
