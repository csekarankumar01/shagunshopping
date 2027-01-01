# Checkout

**Screen:** `/checkout`. **Tables:** `orders`, `order_items`, `cart_items`, `stock_levels`, `stock_holds`, `stock_movements`, `products`, `variants`, `users`, `outbox`.

Examples are real replies, recorded on 2027-01-01 from this code running on the test database with made-up data. Codes and session tokens are replaced with placeholders.

## POST /api/v1/orders
Places an order for everything in the saved cart. Needs sign-in.

| Field | Rule |
|---|---|
| `address` | Same rules as a [saved address](../identity/saved-addresses.md) |
| `paymentMethod` | `online` or `cod` |
| `idempotencyKey` | 8 to 64 characters, new for each checkout. Repeating it returns the first order |

The items come from the saved cart; the request never holds items or prices.

### Paying online
Request (signed in):

```http
POST /api/v1/orders
Cookie: sid=<session-token>
Content-Type: application/json

{
  "address": {
    "fullName": "Asha Verma",
    "phone": "9876543210",
    "line1": "12 Abu Lane",
    "city": "Meerut",
    "state": "Uttar Pradesh",
    "pincode": "250001"
  },
  "paymentMethod": "online",
  "idempotencyKey": "00000000-0000-4000-8000-000000000001"
}
```

Response `201`:

```json
{
  "order": {
    "id": "68db35f2-da57-4d36-a8a7-0bd8dbcbf455",
    "number": 1,
    "status": "pending_payment",
    "paymentMethod": "online",
    "paymentStatus": "unpaid",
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
    "payment": {
      "provider": "test",
      "keyId": null,
      "gatewayOrderId": "test_order_83867a72-10b3-4166-b571-74140dcf52a4",
      "amount": 100700
    }
  },
  "payment": {
    "provider": "test",
    "keyId": null,
    "gatewayOrderId": "test_order_83867a72-10b3-4166-b571-74140dcf52a4",
    "amount": 100700
  }
}
```

`payment` tells the website how to take the money. With Razorpay keys set, `provider` is `razorpay` and `keyId` is filled (see [online payment](../payments/online-payment.md)). Items are held until `expiresAt`, 10 minutes later.

### Cash on delivery
The same request with `"paymentMethod": "cod"`.

Response `201`:

```json
{
  "order": {
    "id": "9a12e1bd-6afa-4164-8c0f-964ec49d494d",
    "number": 3,
    "status": "placed",
    "paymentMethod": "cod",
    "paymentStatus": "unpaid",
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
    "expiresAt": null,
    "createdAt": "2027-01-01T11:58:34.768Z",
    "items": [
      {
        "id": "c8437f14-9ce9-4ccb-8cb9-0f54d28cd4b6",
        "orderId": "9a12e1bd-6afa-4164-8c0f-964ec49d494d",
        "variantId": "52d06531-b3af-44ca-96f6-2ba06ed20083",
        "name": "Daily Sunscreen",
        "label": "50 g",
        "price": 47900,
        "qty": 2
      }
    ],
    "payment": null
  },
  "payment": null
}
```

### Logic
1. Take one checkout at a time per customer. If the key was used before, return that order.
2. Close this customer's earlier unpaid order and free its stock.
3. Price the cart on the server. Refuse an empty cart, an item no longer sold, or COD above the limit.
4. Save the order with copies of names, prices and address.
5. **Online:** hold the stock for 10 minutes. **COD:** take the stock now, empty the cart and queue the "is placed" email.
6. For online orders, open a payment with the gateway after the transaction. If the gateway cannot be reached, the order is closed and its stock freed.

| Status | Message | When |
|---|---|---|
| 400 | Your cart is empty | Nothing in the cart |
| 400 | Cash on delivery is available up to Rs 2,500 | COD above the limit |
| 409 | Not enough stock left for Daily Sunscreen (50 g) | Not enough free stock |
| 503 | Online payment is unavailable right now. Cash on delivery still works. | Payment gateway unreachable |

409 "Something in your cart is no longer sold. Please check your cart." is also possible (from the code, not observed).
