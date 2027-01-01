# My orders

**Screens:** `/orders`, `/orders/[id]`, `/pay/[id]`. **Tables:** `orders`, `order_items` (read only). Needs sign-in.

Examples are real replies, recorded on 2027-01-01 from this code running on the test database with made-up data. Codes and session tokens are replaced with placeholders.

## GET /api/v1/orders
The caller's orders, newest first, at most 100. Each has the same fields as one order.

Request (signed in):

```http
GET /api/v1/orders
Cookie: sid=<session-token>
```

Response `200`, shortened:

```json
[
  {
    "id": "9a12e1bd-6afa-4164-8c0f-964ec49d494d",
    "number": 3,
    "status": "placed",
    "paymentMethod": "cod",
    "paymentStatus": "unpaid",
    "total": 100700,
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
    ]
  },
  {
    "id": "31ae0086-734a-432f-870f-d7471ba0e970",
    "number": 2,
    "status": "expired",
    "paymentMethod": "online",
    "paymentStatus": "unpaid",
    "total": 100700,
    "items": [
      {
        "id": "b81602bf-8e2b-4118-afcf-8239a715bec0",
        "orderId": "31ae0086-734a-432f-870f-d7471ba0e970",
        "variantId": "52d06531-b3af-44ca-96f6-2ba06ed20083",
        "name": "Daily Sunscreen",
        "label": "50 g",
        "price": 47900,
        "qty": 2
      }
    ]
  },
  {
    "id": "68db35f2-da57-4d36-a8a7-0bd8dbcbf455",
    "number": 1,
    "status": "placed",
    "paymentMethod": "online",
    "paymentStatus": "paid",
    "total": 100700,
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
    ]
  }
]
```

## GET /api/v1/orders/:id
Request (signed in):

```http
GET /api/v1/orders/68db35f2-da57-4d36-a8a7-0bd8dbcbf455
Cookie: sid=<session-token>
```

Response `200`:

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

**Logic:** the customer's own order, or any order for the owner. `payment` is filled only while the order waits for an online payment; the page then shows **Pay now**. Internal references such as the gateway's payment id are left out.

| Status | Message | When |
|---|---|---|
| 404 | Order not found | No such order, or someone else's |

## What the customer sees
| `status` | On screen |
|---|---|
| `pending_payment` | Waiting for payment |
| `placed`, `packed`, `delivered`, `cancelled`, `returned` | The same word |
| `shipped` | On the way, with a tracking link if the owner gave one |
| `expired` | Not paid in time |
