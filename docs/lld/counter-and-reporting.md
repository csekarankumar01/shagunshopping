# counter, reporting and notifications

- **counter** (`counter_sales`, `counter_sale_items`, `/owner/counter-sales`): walk-in bills take stock at once and cannot sell held units; a repeated request saves one bill.
- **reporting** (`/owner/dashboard`): read-only totals for today (India time), low stock and best sellers.
- **notifications** (`outbox`): delivered by SMTP locally or Resend when a key is set; five attempts; the text is cleared once sent.
