# 0003: Enforce stock in Postgres

**Status:** accepted

**Decision:** stock is changed by guarded updates inside transactions. Holds are rows with an expiry time.

**Why:** one source of truth, no extra service, and it can be load-tested.

**Considered:** Redis holds (very fast, but can disagree with Postgres after a crash); a single order queue (simple, but no immediate answer for the buyer).

**Revisit if:** load tests show waiting on popular products exceeds our targets.
