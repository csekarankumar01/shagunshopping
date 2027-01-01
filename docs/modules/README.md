# Modules

How each part of the shop works, written from the code on 2027-01-01. Start with [workflow.xlsx](workflow.xlsx), which walks through the shop step by step.

| Module | What it does | Feature files |
|---|---|---|
| [identity](identity/overview.md) | Accounts, sign-in, addresses | [sign-up](identity/sign-up.md), [sign-in](identity/sign-in.md), [password-reset](identity/password-reset.md), [saved-addresses](identity/saved-addresses.md) |
| [catalog](catalog/overview.md) | Products, search, photos | [browse-and-search](catalog/browse-and-search.md), [product-management](catalog/product-management.md), [photo-upload](catalog/photo-upload.md) |
| [inventory](inventory/overview.md) | Stock | [stock-list-and-adjustment](inventory/stock-list-and-adjustment.md), [stock-holds](inventory/stock-holds.md) |
| [cart](cart/overview.md) | Cart, delivery charge | [saved-cart](cart/saved-cart.md), [visitor-cart](cart/visitor-cart.md) |
| [orders](orders/overview.md) | Orders from checkout to delivery | [checkout](orders/checkout.md), [order-tracking](orders/order-tracking.md), [cancel-and-reorder](orders/cancel-and-reorder.md), [order-fulfilment](orders/order-fulfilment.md), [background-work](orders/background-work.md) |
| [payments](payments/overview.md) | Razorpay, refunds | [online-payment](payments/online-payment.md), [test-payment](payments/test-payment.md), [refunds](payments/refunds.md) |
| [counter](counter/overview.md) | Walk-in bills | In the overview |
| [notifications](notifications/overview.md) | Emails | In the overview |
| [reporting](reporting/overview.md) | Owner's daily figures | In the overview |
| [health](health/overview.md) | Is it running? | In the overview |

> **Razorpay is still on test keys in production.** Orders "paid online" on the live site bring in no real money yet.

## Rules for every API
- **Address:** paths start with `/api/v1`. Locally the API is `http://localhost:4000`. The website passes `/api/...` on to it, so browsers use the shop's own address.
- **Sign-in:** a cookie named `sid`. Every endpoint needs it unless marked public. `/owner/...` needs the owner.
- **Money** is in whole paise: 49900 is ₹499. **Times** are in UTC.
- **Success:** 200, or 201 for most POST requests, even those that create nothing. An empty reply is `{}`.
- **Errors** always look like this. `message` is a list when fields are wrong (the error tables show such a list joined with ` / `). Quote `requestId` to find the request in the logs.

```json
{
  "statusCode": 401,
  "message": "Please sign in",
  "requestId": "4dcd3471-4353-441d-86ac-7a53c68cc992"
}
```

| Status | Meaning |
|---|---|
| 400 | Something in the request is wrong |
| 401 | Not signed in |
| 403 | Not allowed, or sent from another website |
| 404 | Not found, or not yours |
| 409 | Cannot be done now, such as out of stock |
| 413 | File too large |
| 429 | Too many tries |
| 500 | A fault in the API; details are only in the logs |
| 503 | An outside service, or the database in the health check, is down |

## What "Working" means
Backed by an automated test, or by a reply seen while writing this; the Evidence column says which. On 2027-01-01 all 66 unit tests and 68 database tests passed. The browser tests (`tests/e2e`) and the load test were read but not run again; `CLAUDE.md` records them passing. Nothing was checked on the live site.
