# Deploy

Website on Vercel, API on Render, Postgres on Neon. Do it all on the test address first.

## Accounts and secrets (owner)
| Need | Where |
|---|---|
| The shop's GitHub repository, after turning off the old site's auto-deploy in Vercel and Render | github.com |
| Postgres database in Singapore; copy the direct connection string | neon.tech |
| Cloudinary address `cloudinary://...` | cloudinary.com, dashboard |
| Razorpay keys: test first, live at the switch | Razorpay dashboard |
| Resend key; domain already verified | resend.com |

## 1. API on Render
New > Blueprint > choose the repository (`render.yaml`). Fill in:
- `DATABASE_URL`: from Neon. `FRONTEND_ORIGIN`: the website's exact address, no trailing slash.
- `OWNER_EMAIL`, `OWNER_PASSWORD` (12 characters or more). Used once.

## 2. Website on Vercel
New project from the repository (the old project stays as it is), **Root Directory** `frontend`. Set `NEXT_PUBLIC_API_URL` to the Render address, then deploy. Put the resulting address into Render's `FRONTEND_ORIGIN`.

## 3. Outside settings
- GitHub repository variable `API_URL` = the Render address (keeps it awake).
- Razorpay webhook: `<website>/api/v1/payments/webhook`, event `payment.captured`, same secret as `RAZORPAY_WEBHOOK_SECRET`. Turn on auto-capture.

## 4. Check on the test address
Sign up, pay, cancel, refund; owner packs and ships; upload a photo; bill a counter sale. Then sign in wrongly 11 times from one phone and confirm another phone can still sign in.

## 5. Switch
1. Check every stock count under **Stock**: they were copied from a list, not counted.
2. Put live Razorpay keys and webhook in Render.
3. In Vercel move `www.shagunshopping.com` and `shagunshopping.com` from the old project to the new one.
4. Set `FRONTEND_ORIGIN=https://www.shagunshopping.com`.

**To go back:** move the two domains to the old project. Orders taken on the new site stay in Neon.

## Limits of free plans
- Neon's free database rests when unused. The API is built to let it: point monitors at `/api/v1/health/live`, not `/api/v1/health`, which queries the database.
- Render gives a monthly allowance of free hours. Keeping both the old and new API awake may exceed it; check the dashboard, and stop the old keep-awake job after the switch.
- Without a reverse proxy that sets the visitor's address, sign-in is limited per email and overall, not per visitor.
