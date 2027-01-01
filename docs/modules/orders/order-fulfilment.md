# Pack, ship, deliver and return

**Screen:** `/owner/orders`. Owner only.

Examples are real replies, recorded on 2027-01-01 from this code running on the test database with made-up data. Codes and session tokens are replaced with placeholders.

## GET /api/v1/owner/orders
The latest 100 orders from all customers. `status` (optional) is any order status.

Request (as the owner):

```http
GET /api/v1/owner/orders?status=placed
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
    "address": {
      "city": "Meerut",
      "line1": "12 Abu Lane",
      "phone": "9876543210",
      "state": "Uttar Pradesh",
      "pincode": "250001",
      "fullName": "Asha Verma"
    },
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
    "id": "68db35f2-da57-4d36-a8a7-0bd8dbcbf455",
    "number": 1,
    "status": "placed",
    "paymentMethod": "online",
    "paymentStatus": "paid",
    "total": 100700,
    "address": {
      "city": "Meerut",
      "line1": "12 Abu Lane",
      "phone": "9876543210",
      "state": "Uttar Pradesh",
      "pincode": "250001",
      "fullName": "Asha Verma"
    },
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
| Status | Message | When |
|---|---|---|
| 400 | status: Invalid option: expected one of "pending_payment", "placed", "packed", "shipped", "delivered", "cancelled", "expired", "returned" | Unknown status |

**Tables:** reads `orders`, `order_items`.

## POST /api/v1/owner/orders/:id/status
Moves an order one step.

| Field | Rule |
|---|---|
| `status` | `packed`, `shipped`, `delivered`, `returned` or `cancelled` |
| `trackingUrl` | Optional `http` or `https` link. The screen asks for it when shipping |

Request (as the owner):

```http
POST /api/v1/owner/orders/9a12e1bd-6afa-4164-8c0f-964ec49d494d/status
Cookie: sid=<session-token>
Content-Type: application/json

{ "status": "shipped", "trackingUrl": "https://courier.example/track/123" }
```

Response `201`:

```json
{}
```

**Allowed moves**
| From | To |
|---|---|
| `placed` | `packed`, `cancelled` |
| `packed` | `shipped`, `cancelled` |
| `shipped` | `delivered`, `returned` |
| `pending_payment` | `cancelled` |

**Logic**
- Each move locks the order and queues an email to the customer, with the tracking link if given.
- **Delivered:** a COD order becomes `paid`.
- **Returned:** the stock goes back on the shelf. If it was paid, a refund starts.
- **Cancelled:** works exactly like a [customer's cancellation](cancel-and-reorder.md).

| Status | Message | When |
|---|---|---|
| 409 | An order that is placed cannot become delivered | The step is not allowed |
| 400 | trackingUrl: Invalid URL | Not a real link |

404 "Order not found" for an unknown id.

**Tables:** updates `orders`; adds to `outbox`; reads `order_items` and `users`. Returns and cancellations also change `stock_levels` and `stock_movements`, or `stock_holds` for an unpaid order.
