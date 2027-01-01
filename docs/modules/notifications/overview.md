# notifications: overview

Small module with **no API**. Other modules queue emails through it, and [background work](../orders/background-work.md) sends them.

## What it does
Writes each email to the `outbox` table, then sends it and tries again if that fails.

## Business requirements
- An email exists only if the change it reports was saved.
- A mail outage must not stop an order or lose an email.
- Tests never send real email.

## Features
| Feature | Status | Evidence |
|---|---|---|
| Queue with the change | Working | Every order and sign-up test |
| Send and retry | Working | `notifications.int-spec.ts`; sending observed with the local test inbox |
| Real email through Resend | Working once: the owner received a sign-up email on 2027-01-01 (`CLAUDE.md`); not tried again here | No automated test |

**Not built:** SMS or WhatsApp, designed (HTML) emails, unsubscribe, an alert to the owner for new orders.

## Emails sent
| When | Subject |
|---|---|
| Sign-up, resend, or sign-in before confirming | Confirm your email: 123456 |
| Forgot password | Reset your password: 123456 |
| Sign-up with an email that has an account | You already have an account |
| Order placed, packed, shipped, delivered, returned or cancelled | Your order #1 is placed (and so on) |
| Payment came too late | Your order #1 could not be completed |
| Refund sent | Your order #1 has been refunded |

Observed example, for an order sent with a tracking link:

```
Subject: Your order #3 is shipped

Hello Asha Verma,

Your order #3 is shipped. Track it here: https://courier.example/track/123

ShagunShopping
```

## Logic
1. `queue` adds a row using the caller's transaction.
2. Each round takes up to 10 unsent emails that are due, and locks them so they cannot be sent by two copies at once.
3. Sent: `sent_at` is filled and the body is cleared, as it may hold a code.
4. Failed: `attempts` goes up. Retries come 1, 4, 9 and 16 minutes after the email was queued. After 5 failures it is given up and stays unsent.

**Which service:** Resend when `RESEND_API_KEY` is set, otherwise the local test inbox. None in tests. Production refuses to start without the key.

**Note:** the code is also in the subject, and the subject is **kept** after sending (observed). Codes stop working after 10 minutes or once used.

## Database tables
| Table | Read | Changed |
|---|---|---|
| `outbox` | Finding emails to send | Added by other modules; `attempts`, `sent_at` and `body` updated when sending. Never deleted |
