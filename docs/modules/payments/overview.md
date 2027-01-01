# payments: overview

## What it does
Connects the shop to Razorpay: opens a payment, checks that it is genuine, and sends money back. Without Razorpay keys, a built-in test gateway takes its place.

> **Razorpay is still on test keys in production** (as of 2027-01-01, from `CLAUDE.md`). An order that says "paid online" on the live site has brought in **no real money**. Live keys and a live webhook are still to be set.

## Business requirements
- A payment counts only with Razorpay's own signature, never because the browser says so.
- The same payment reported twice must count once.
- A payment that arrives too late is honoured if stock is free, otherwise refunded.
- If Razorpay is down, cash on delivery still works.
- The test payment page must never work in production.

## Features
| Feature | File | Status | Evidence |
|---|---|---|---|
| Online payment: check and webhook | [online-payment.md](online-payment.md) | Working in tests; paid in the browser on Razorpay **test** mode (`CLAUDE.md`) | `razorpay-gateway.spec.ts`, `payments.int-spec.ts`, `outage.int-spec.ts` |
| Test payment page | [test-payment.md](test-payment.md) | Working, outside production only | `orders.int-spec.ts`, browser test |
| Refunds | [refunds.md](refunds.md) | Working in tests; a real Razorpay refund has not been seen | `razorpay-gateway.spec.ts`, `payments.int-spec.ts` |

## Talking to Razorpay
| When | Razorpay call |
|---|---|
| Checkout | `POST /orders` |
| Before closing an unpaid order | `GET /orders/:id/payments` (looks for a captured payment) |
| Refund | `GET /payments/:id`, then `POST /payments/:id/refund` |

Calls stop after 10 seconds. Only the signature check uses no network.

**Settings needed:** `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and auto-capture switched on in Razorpay. Production refuses to start without the two keys. It does **not** check for the webhook secret; without it every webhook is refused.

## Database tables
This module has no tables. Payment details are on the order and are changed through the orders module.

| Table | Read | Changed |
|---|---|---|
| `orders` | `gateway_order_id`, to match a payment to its order | `status`, `payment_status`, `gateway_order_id`, `gateway_payment_id`, `refund_attempts` |
| `order_items`, `users` | When an order is paid | Never |
| `stock_levels`, `stock_holds`, `stock_movements`, `cart_items`, `outbox` | | When an order is paid, through their own modules |
