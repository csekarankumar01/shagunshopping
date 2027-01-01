# Test payment page

Lets a developer finish or fail a payment with no Razorpay account. **Screen:** `/pay/[id]`, when the order's `provider` is `test`. **Tables:** same as [online payment](online-payment.md#what-happens-when-a-payment-counts); a failure changes only `orders`, `stock_levels` and `stock_holds`.

Examples are real replies, recorded on 2027-01-01 from this code running on the test database with made-up data. Codes and session tokens are replaced with placeholders.

## POST /api/v1/payments/test/:orderId
Needs sign-in and the caller's own order. `outcome` is `success` or `failure`.

Request (signed in):

```http
POST /api/v1/payments/test/68db35f2-da57-4d36-a8a7-0bd8dbcbf455
Cookie: sid=<session-token>
Content-Type: application/json

{ "outcome": "success" }
```

Response `201`:

```json
{
  "id": "68db35f2-da57-4d36-a8a7-0bd8dbcbf455",
  "number": 1,
  "status": "placed",
  "paymentMethod": "online",
  "paymentStatus": "paid",
  "itemsTotal": 95800,
  "deliveryFee": 4900,
  "total": 100700,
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
  "expiresAt": "2027-01-01T12:08:34.702Z",
  "createdAt": "2027-01-01T11:58:34.694Z",
  "items": [
    {
      "id": "bf350407-9afa-4274-bc7b-01d167c343fa",
      "orderId": "68db35f2-da57-4d36-a8a7-0bd8dbcbf455",
      "variantId": "52d06531-b3af-44ca-96f6-2ba06ed20083",
      "name": "Daily Sunscreen",
      "label": "50 g",
      "price": 47900,
      "qty": 2
    }
  ],
  "payment": null
}
```

With `"outcome": "failure"` (shortened):

Response `201`, shortened:

```json
{ "number": 2, "status": "expired", "paymentStatus": "unpaid", "payment": null }
```

**Logic**
1. If Razorpay keys are set, or this is production, the page does not exist (404).
2. `success` counts as a payment, exactly like a real one.
3. `failure` closes the order as `expired` and frees the stock.

| Status | Message | When |
|---|---|---|
| 404 | Not Found | Razorpay is in use, or production |

404 "Order not found" for someone else's order; 400 for any other outcome.
