# Product overview

## Goal
A showcase project for GitHub and a resume that works well for users and holds up to an interviewer reading the code. The family shop will not use it for now.

## Idea
One system for the shop counter and the website, sharing the same stock.

## Users
Two roles for now:
- **Customer:** browse, search, choose by skin type or shade, buy, reorder, track their own orders.
- **Owner (super-admin):** full access, including billing walk-in sales, adding stock, packing orders, prices and reports.

A staff role is not in scope for now.

## Access rules
- Visitors can browse and add to the cart without logging in.
- Placing an order requires login. There is no guest checkout.
- **Proposed:** a visitor's cart is kept in the browser and merged into their account cart at login.

## Payments
Online orders support online payment (Razorpay, test mode) and cash on delivery.

## Hard problem
The last unit being bought at the counter and online at once. Stock is held during payment and released if payment fails. A load test with simulated buyers must prove this.

## Order of work
1. Foundation, catalog and stock
2. Visual identity and storefront
3. Checkout and payments
4. Counter billing and admin
5. Search and recommendations

## Environments
Local only for now. UAT and production are deferred.
