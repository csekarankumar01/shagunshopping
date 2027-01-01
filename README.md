# ShagunShopping

One system for a cosmetics shop's website and counter, sharing the same stock. A rebuild of [shagunshopping.com](https://shagunshopping.com): same look and catalogue, new design underneath.

**The problem it solves:** the last unit must never be sold twice. In the load test, 500 buyers order 10 units at once; exactly 10 succeed (`npm run test:load`).

## Run it locally

You need Node 24 and Docker.

```bash
npm install
cp .env.example .env
npm run services:up     # Postgres (shagun_db, port 5433) and a test inbox
npm run db:migrate
npm run db:seed         # the shop's catalogue and a local owner account
npm run dev
```

| What | Address |
|---|---|
| Shop | http://localhost:3000 |
| Owner area | http://localhost:3000/owner |
| Test inbox (sign-in codes arrive here) | http://localhost:8025 |
| API documentation | http://localhost:4000/api/docs |

**Demo owner:** `owner@shagun.local` / `owner-demo-123` (local demo data only).

**With real keys in `.env`:** `RAZORPAY_*` replaces the test payment page with Razorpay checkout, and `RESEND_API_KEY` sends codes to real addresses instead of the test inbox. Tests ignore both.

## Try it end to end

1. Browse and add to the cart without signing in.
2. Check out, create an account, read the code in the test inbox.
3. Pay online on the test payment page (or simulate a failure), or choose cash on delivery.
4. In another browser, sign in as the owner: pack and ship the order.
5. Bill a walk-in sale under **Counter bill** and watch the stock fall.
6. Cancel an order and see the stock return and the refund recorded.

## Built with

Next.js, NestJS, Postgres with Drizzle, TypeScript throughout. Design and decisions: [docs](docs/README.md).

## Checks

```bash
npm run build && npm run lint && npm run typecheck
npm test                  # unit tests
npm run test:int          # API tests against real Postgres
npx playwright install chromium   # once
npm run test:e2e          # browser journeys on the test database; stop `npm run dev` first
npm run test:load         # after a build
```

## Not done

Not deployed yet; see [the deploy guide](docs/guides/deploy.md). Product photos are links to Cloudinary and the brands' own sites; new uploads go to Cloudinary when `CLOUDINARY_URL` is set, otherwise to the server's disk. Product reviews from the old site are not rebuilt. Real Razorpay and Resend have not been exercised (no keys). No invoices with GST, coupons or courier integration.
