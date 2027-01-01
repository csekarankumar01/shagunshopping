# orders and payments

**Tables:** `orders`, `order_items`. **Endpoints:** `/orders`, `/owner/orders`, `/payments/{verify,webhook,test/:id}`.

- One idempotency key per checkout, so a double click places one order. A new checkout replaces an unfinished one and frees its held stock.
- Every change to an order locks its row first.
- Online orders hold stock for 10 minutes. Before releasing an unpaid order, the gateway is asked whether it was paid. If it cannot answer for 30 minutes, the stock is freed but the order stays open, and a payment found later is treated like a late one.
- Payment for an expired order is accepted if stock is still free, otherwise refunded. Payment for a cancelled order is refunded.
- Owner moves: placed, packed, shipped, then delivered or returned. Customers may cancel before shipping.
- The gateway is Razorpay when keys are set, otherwise a test gateway that production refuses.
