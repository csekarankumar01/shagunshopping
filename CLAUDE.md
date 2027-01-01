# ShagunShopping

Rebuild of shagunshopping.com (a family cosmetics shop in Meerut) as a GitHub and resume project. Website and counter share one stock.

**Keep this file current:** after any piece of work or decision, update "Done", "Next" and "Open issues". Keep it short.

## Working rules
- Test first. Clear module folders and names. Everything through the API. No stored procedures. Postgres in Docker with migrations.
- Show how a UI change will look before building it, when asked.
- Never merge into `main` or push unless told. The live site changes only as part of the launch, with the owner's go-ahead. The old project (`~/Desktop/Karan's MainProject`) is read-only reference.
- Only touch the containers `shagun_db` and `shagun_mail`. Secrets go in `.env`, added by the owner.
- No invented reviews, coupons or claims on the site.

## Stack and layout
Next.js (`frontend/`), NestJS + Drizzle + Postgres (`backend/`), shared zod types (`packages/shared/`), `tests/e2e`, `tests/load`, design docs in `docs/`.

## Run and check
`npm run services:up && npm run db:migrate && npm run db:seed && npm run dev`. Shop :3000, API :4000 (`/api/docs`), test inbox :8025, Postgres :5433. Local owner login is in `README.md`.

Checks: `npm run lint`, `typecheck`, `build`, `test`, `test:int`, `test:e2e` (stop `dev` first), `test:load`. Don't run `test:int` and `test:e2e` together (same test database).

## Branches (each builds on the one above)
| Branch | Holds |
|---|---|
| `main` | everything below, merged 2027-01-01, not pushed |
| `foundation` | project setup and CI |
| `app` | full shop, styled like the current live site |
| `ui-immersive` | bonkerscorner.com-style UI |
| `review-fixes` | full review and fixes, merged |
| `launch` | deploy work, merged into `main` and pushed |

## Done (as of 2027-01-01)
- Accounts, catalogue, stock, cart, orders, test/Razorpay payments, owner panel, counter billing, email outbox.
- 55 real products from the live site, photos by link (Cloudinary, Amazon, Shopify, moxiebeauty.in).
- Delivery ₹49, free from ₹1,199 online / ₹1,499 COD; COD up to ₹2,500.
- Immersive UI: slideshow, mega menu, search, filter and bag drawers, phone layout.

- Review on `review-fixes` (2027-01-01): fixed account takeover via pre-registration, reset code usable to sign in, sign-in limit shared by all visitors, checkout deadlock, stock stuck while Razorpay is down, mail dropped after 15 s, endless "Loading…" after session expiry, NUL-byte 500s, security headers, build-tool advisories. All checks pass.

## Next
- 2027-01-01: home page: Skincare/Haircare photos are now crops of the owner's shelf photos (`frontend/public/shelf_*.jpg`), editorial guides section removed, as the owner asked. Pushed 2027-01-01.
- 2027-01-01: catalogue growth is cosmetics only for now: Fixderma, Lotus, Pilgrim, Oshea first. Product lists and photo links from the brands' own sites are in `~/Desktop/shagunshopping-catalogue/` (`stock-list.html` to tick stocked items). Waiting for the owner's ticked list, then import. 84 items read off shelf photos were added to the LOCAL database only (`add-to-local.py` there), with made-up stock (2, shades 1) and MRP from brand sites. Not in `catalog.json` on purpose (live set-up ignores it once an owner exists). Owner asked to publish with stock 10: they run `go-live.py` there with the live owner login; check `added-to-live.txt` to see if done. Get distributor OK to use brand photos.
- 2027-01-01: the owner asked to undo the real-photo banner (edits looked artificial) and to drop the slides. The earlier storefront image is back as a single full-width banner. A fresh photo of the tidied shop is the way to try again.
- Header and footer logo is the one-line "SHAGUN SHOPPING" in Jost (owner's choice). The home banner now uses the owner's real shop photo (perspective-corrected, cropped to drop the neighbour's gate): words beside it on computers, above it on phones. Published 2027-01-01.
- Module documentation written 2027-01-01 in `docs/modules/` (workflow.xlsx, per-module overview and feature files). Open findings from it: `outbox` subject keeps the code; production starts without `RAZORPAY_WEBHOOK_SECRET`; no new-order email to the owner; sign-up/sign-in can send more codes than the resend limit; upload test can reach real Cloudinary.
- **LIVE on https://www.shagunshopping.com since 2027-01-01** (Vercel project `shagunshopping-dkt6`; apex redirects to www). Checked after the move: pages, products, sign-in origin. Still to do: live Razorpay keys and webhook (test keys now, so "paid online" orders carry no money), real stock counts, a full test order, then remove the `ping-old-shop` job and old services. Rollback: move the domains back to Vercel project `shagunshopping`.
- 2027-01-01: new tab icon (red square, white block S) chosen by the owner. Domain move in progress: Render `FRONTEND_ORIGIN` is already https://www.shagunshopping.com; Razorpay is still on test keys.
- Sign-up code screen has "Resend code", limited by the API to 3 per email per hour. Watch: the e2e filter-drawer journey failed once on 2027-01-01 and passed on rerun.
- **Test site is live (2027-01-01):** https://shagunshopping-dkt6.vercel.app (Vercel, root `frontend`), API https://shagun-api-33ql.onrender.com (Render blueprint, deploys on push to `main`), Neon `shagun-db`. GitHub variable `API_URL` and the Razorpay test webhook are set.
- Now: owner tests the test site. Before moving the domain: live Razorpay keys and webhook, real stock counts, `FRONTEND_ORIGIN` to the domain. Old server and old webhook stay for rollback.
- Neon database `shagun-db` (Singapore, free, made through Vercel) exists and is empty. Background work rests when idle so the free compute allowance lasts; keep-awake and host checks use `/api/v1/health/live`.
- **Launch on shagunshopping.com** (owner asked 2027-01-01): spec in `docs/superpowers/specs`, steps in `docs/guides/deploy.md`. GitHub `main` replaced with this code on 2027-01-01, after the owner turned off Vercel and Render auto-deploy for the old site. Old code backed up at `~/Desktop/shagunshopping-old-site-backup.bundle`. Keep the old site and its database untouched for rollback.
- Push `main` only when the owner says.
- `.env` now has the old shop's Razorpay **test** keys and Resend key (real email). Owner received a real sign-up email (2027-01-01). Razorpay test checkout paid in the browser too.
- **On hold:** making the design different from Bonkers Corner (ideas discussed: shop by concern, routine builder, bill-style bag, wine/gold colours). UI stays as is for now.
- Later: fix minor UI bugs (no audit completed yet), UAT, deployment, live Razorpay keys.

## Open issues
- 4 Moxie products show no photo (browser blocks `moxiebeauty.in`); re-upload to Cloudinary.
- Storefront photo says "Est. 2024"; site says since 2000.
- Makeup, Fragrance, Wellness are empty but listed in menus.
- Before going public: reverse proxy must set `X-Forwarded-For` (else no per-address sign-in limit); set `NODE_ENV=production`, Resend key, Razorpay webhook secret and auto-capture.
- "No extra charge for cash" (home, policies) is wrong for ₹1,199–₹1,498 bags: COD pays ₹49 delivery, online is free.
- Not built: product reviews, Cloudinary uploads, GST invoices, coupons, courier integration.
- Live site (not this code) asks visitors for local-network permission: it calls `localhost:1337`.
