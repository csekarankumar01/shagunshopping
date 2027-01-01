# Refunds

Refunds are automatic and have **no API of their own**. They are always for the full total, including delivery.

**Status:** covered by tests with a stand-in gateway. A refund through real Razorpay has not been seen, and with test keys no money moves.

## When a refund starts
- A paid order is cancelled by the customer or the owner.
- A paid parcel comes back (`returned`).
- A payment arrives for a cancelled order, or when the stock has gone.

The order's `payment_status` becomes `refund_pending`.

## Logic
1. [Background work](../orders/background-work.md) picks up to 20 waiting refunds, those with the fewest failures first.
2. Ask Razorpay whether the payment was already refunded, in case an earlier reply was lost. If not, send the refund.
3. Mark the order `refunded` and queue the "has been refunded" email.
4. On failure, add one to `refund_attempts` and try again later. There is no limit on tries.

A cash on delivery order paid at the door is `paid` only once delivered, and a delivered order cannot be returned in the system. Any cash refund is handled outside it.

**Owner's view:** "Refunds in progress" on the **Today** screen. A number that stays above zero means a refund is stuck and needs a look in Razorpay.

**Tables:** reads and updates `orders`; reads `users`; adds to `outbox`.
