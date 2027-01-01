# High-level design

**Status:** approved on 2026-12-31, including the items marked **(P)**, which began as proposals.

## 1. Intent
A showcase product for GitHub and a resume: one system for a cosmetics shop's counter and website, sharing the same stock.

**Goals**
- Never sell the same unit twice, and prove it with tests.
- A fast, mobile-first store with its own identity.
- Code a newcomer can follow from folder and file names.

**Non-goals:** staff role, guest checkout, multiple shops or sellers, native apps, UAT and production for now.

**Anti-goals:** technology added only to impress; documents claiming features that are not built.

**Constraints:** TypeScript, TDD, code-first migrations, API only, no stored procedures, Postgres in Docker, runs locally.

## 2. Shape

```
Browser --> Website (Next.js) --> API (NestJS) --> Postgres
                                     |--> Payment gateway (Razorpay test mode)
                                     '--> Background worker --> Email
```

## 3. Users
| Who | Can do |
|---|---|
| Visitor | Browse, search, fill a cart |
| Customer | Everything above, order, cancel before shipping, track, reorder |
| Owner | Super-admin: products, stock, counter sales, orders, reports |

## 4. Modules
| Module | Owns |
|---|---|
| identity | Accounts, sign-in, roles, addresses |
| catalog | Products, variants (shade, size), images, search |
| inventory | Stock, holds, stock history |
| cart | Saved carts and merging at login |
| orders | Online orders and their status |
| payments | Gateway calls, payment events, refunds |
| counter | Walk-in bills |
| notifications | Emails |
| reporting | Owner dashboard (reads only) |

A module changes only its own tables. Others go through its public service. Only **inventory** changes stock.

## 5. Data (high level)
`users`, `addresses`, `products`, `variants`, `carts`, `cart_items`, `orders`, `order_items`, `stock_levels`, `stock_holds`, `stock_movements`, `counter_sales`, `counter_sale_items`, `outbox`. Payment details are kept on the order.

- Stock is per variant: `on_hand` and `held`. Available is `on_hand - held`.
- A database rule keeps `0 <= held <= on_hand`.
- Order and bill lines copy name and price at the time of sale.
- Money is stored as whole paise.

## 6. Stock rules
| Situation | Effect on stock |
|---|---|
| Online payment started | Held for 10 minutes |
| Payment succeeds | Hold becomes a sale |
| Payment fails or times out | Released |
| COD order placed | Taken immediately |
| Order cancelled before shipping (by anyone) | Returned |
| Counter sale | Taken immediately; held units cannot be sold |
| Payment arrives after hold expired | Sold if stock is free, otherwise refunded and customer told |

Adding to the cart holds nothing.

## 7. How correctness is kept
- An order's items are held or taken all together, or not at all.
- Items are locked in a fixed order so two orders cannot deadlock.
- A hold changes state only once, so payment and expiry cannot both use it.
- Repeated payment events and double-clicked orders have no extra effect.
- **(P)** A payment for a cancelled order is refunded.
- **(P)** Cancelling a paid order starts a refund automatically.

## 8. Order status **(P)**

```
pending_payment --> placed --> packed --> shipped --> delivered
       |              |          |           '--> returned
       '--> expired   '----------'--> cancelled
```

COD orders start at `placed`. An expired order with a late payment moves to `placed` if stock is free. A parcel refused at the door is `returned`, and stock is added back when the owner confirms it.

Payment status is tracked separately from order status.

## 9. Failures
| Failure | Response |
|---|---|
| Payment gateway down | Online payment unavailable, hold released, COD still works |
| Gateway message never arrives | **(P)** Worker asks the gateway before releasing a hold |
| Email service down | Order succeeds; email is retried after 1, 4, 9 and 16 minutes |
| Worker stops | Overdue holds are processed when it restarts |

## 10. Technical choices **(P)**
| Area | Choice |
|---|---|
| Sign-in | Email and password, email code to verify, secure cookie sessions |
| Owner account | Created by a setup script, never by public signup |
| Database library | Drizzle (tables defined in TypeScript) |
| Background jobs | Outbox table and a timer in the API, so no Redis ([0004](../decisions/0004-outbox-and-in-process-worker.md)) |
| Search | Postgres text search with typo tolerance |
| Local services | Docker: Postgres (`shagun_db`) and a test email inbox (`shagun_mail`) |
| Images | Local folder behind an interface that cloud storage can replace |
| API docs | OpenAPI, generated from the code |
| Email delivery | Resend in UAT and production; the test inbox locally and in tests, chosen by a setting |
| Language version | TypeScript 6.0, until the NestJS and lint tools support 7 |

## 11. Quality
- **Security:** permission checked in the API on every request; input validated; rate limits on sign-in; gateway messages verified by signature.
- **Visibility:** structured logs with a request id, and a health check.
- **Tests:** unit tests; real-Postgres tests for stock and payments; browser tests for checkout; a fake gateway for automated tests.
- **Load test (P):** 500 buyers compete for 10 units; exactly 10 succeed and none are oversold.

## 12. Build order
1. Foundation, identity, catalog, inventory
2. Visual identity and storefront
3. Cart, orders, payments, notifications
4. Counter and reporting
5. Smarter search and recommendations

## 13. Left to each module's design
Endpoints, columns, classes, error messages, delivery charges, COD limit and screen designs.
