# Online payment

**Screen:** `/pay/[id]`. **Tables:** see [Logic](#what-happens-when-a-payment-counts).

Examples below were recorded on 2027-01-01 from this code with a stand-in for Razorpay that makes no network calls but checks signatures with the real code. Ids and signatures are placeholders.

## The path of a payment
1. Checkout creates the order and a Razorpay order ([checkout](../orders/checkout.md)).
2. The website opens Razorpay's window with `keyId`, `gatewayOrderId` and `amount`.
3. The customer pays. Razorpay gives the browser a payment id and a signature.
4. Two messages can now confirm it: the browser calls **verify**, and Razorpay calls the **webhook**. Whichever comes first counts; the other changes nothing.
5. If both are lost, [background work](../orders/background-work.md) asks Razorpay before closing the order.

## POST /api/v1/payments/verify
The browser reports a finished payment. Needs sign-in, and the order must be the caller's own.

Request (signed in):

```http
POST /api/v1/payments/verify
Cookie: sid=<session-token>
Content-Type: application/json

{
  "orderId": "6aa2e95f-e046-40fb-a522-5136ff86372d",
  "gatewayPaymentId": "pay_EXAMPLE1",
  "signature": "<signature from Razorpay>"
}
```

Response `201`:

```json
{
  "id": "6aa2e95f-e046-40fb-a522-5136ff86372d",
  "number": 1,
  "status": "placed",
  "paymentMethod": "online",
  "paymentStatus": "paid",
  "itemsTotal": 30000,
  "deliveryFee": 4900,
  "total": 34900,
  "address": {
    "city": "Meerut",
    "line1": "12 Abu Lane",
    "phone": "9876543210",
    "state": "Uttar Pradesh",
    "pincode": "250001",
    "fullName": "Asha Verma"
  },
  "trackingUrl": null,
  "refundAttempts": 0,
  "expiresAt": "2027-01-01T12:08:35.252Z",
  "createdAt": "2027-01-01T11:58:35.249Z",
  "items": [
    {
      "id": "ac1a66b1-35fb-4210-842c-02f150ebb0f1",
      "orderId": "6aa2e95f-e046-40fb-a522-5136ff86372d",
      "variantId": "d0e6cfec-6f4c-4edf-915c-30c387f20cb8",
      "name": "Rose Face Wash",
      "label": "100 ml",
      "price": 30000,
      "qty": 1
    }
  ],
  "payment": null
}
```

**Logic:** recompute the signature from the saved gateway order id, the payment id and the secret key, and compare. If it matches, the payment counts. The order's status does not matter here, as money can arrive late.

| Status | Message | When |
|---|---|---|
| 400 | Payment could not be verified | The signature is wrong, or the order has no gateway reference |

404 "Order not found" for someone else's order.

## POST /api/v1/payments/webhook
Razorpay's server reports a captured payment. Public, but only a correct signature is accepted.

Request:

```http
POST /api/v1/payments/webhook
x-razorpay-signature: <signature from Razorpay>
Content-Type: application/json

{
  "event": "payment.captured",
  "payload": {
    "payment": {
      "entity": { "id": "pay_EXAMPLE2", "order_id": "order_EXAMPLE2" }
    }
  }
}
```

Response `200`:

```json
{}
```

**Logic:** check the signature over the exact bytes received, using the webhook secret. Act only on `payment.captured`. Other events, and payments for unknown orders, get 200 and change nothing.

| Status | Message | When |
|---|---|---|
| 400 | Invalid signature | Wrong signature, or no webhook secret is set |

## What happens when a payment counts
| Order is | Result |
|---|---|
| Waiting, stock held | `placed` and `paid`; the hold becomes a sale |
| Waiting or expired, hold gone, stock still free | `placed` and `paid`; stock is taken now |
| Waiting or expired, stock gone | `expired` and `refund_pending` |
| Cancelled | Stays cancelled, `refund_pending` |
| Already paid or refunded | Nothing changes |

When placed, the items leave the cart and the "is placed" email is queued. Otherwise the customer gets "could not be completed", with the refund amount.

**Tables:** updates `orders`, `stock_levels`, `stock_holds`; adds to `stock_movements` and `outbox`; deletes from `cart_items`; reads `order_items` and `users`.
