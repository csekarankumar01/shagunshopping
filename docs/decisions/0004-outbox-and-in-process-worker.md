# 0004: Email outbox and in-process background work

**Status:** accepted; replaces the pg-boss proposal in the high-level design.

**Decision:** emails are rows in an `outbox` table written in the same transaction as the change they report. A timer in the API process expires unpaid orders, sends refunds and delivers email.

**Why:** the same guarantee as a job queue with one table and no extra library.

**Cost:** background work stops with the API (overdue work is picked up on restart). Split it into its own process if the API is ever run as several copies; the row locks already make that safe.
