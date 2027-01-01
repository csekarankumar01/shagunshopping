# identity: overview

## What it does
Looks after people: signing up, confirming an email, signing in and out, resetting a password, and saved delivery addresses. It also holds the guard that checks every request in the whole API.

## Business requirements
- Anyone can browse and fill a cart. Placing an order needs an account; there is no guest checkout.
- Two roles: **customer** and **owner**. The owner account is made by a set-up script, never by public sign-up.
- Only the person who can read an inbox may activate an account for that email.
- Nobody can find out which emails have accounts from the sign-up, resend or forgot-password replies.
- Guessing passwords and codes must be slow: tries are limited.
- Customers see and change only their own addresses.

## Features
| Feature | File | Status | Evidence |
|---|---|---|---|
| Sign up and confirm email | [sign-up.md](sign-up.md) | Working | `identity.int-spec.ts`, `takeover.int-spec.ts`, browser test |
| Resend code, 3 an hour | [sign-up.md](sign-up.md) | Working | `limits.int-spec.ts`, browser test |
| Sign in, sign out, who am I | [sign-in.md](sign-in.md) | Working | `identity.int-spec.ts`; sign-out observed |
| Limits on tries | [sign-in.md](sign-in.md#limits-on-tries) | Working | `limits.int-spec.ts`, `shared-address.int-spec.ts` |
| Password reset | [password-reset.md](password-reset.md) | Working | `identity.int-spec.ts` |
| Saved addresses | [saved-addresses.md](saved-addresses.md) | Working | `identity.int-spec.ts` |
| Access guard (roles, other websites) | below | Working | `identity.int-spec.ts` |

**Not built:** changing name or email, editing a saved address (remove and add again), a staff role, deleting an account.

## The access guard
Runs before every endpoint (`access.guard.ts`), in this order:
1. A change (not GET, HEAD or OPTIONS) sent from another website's page is refused with 403. Outside production, any `http://localhost` port is also allowed.
2. On sign-in endpoints, the number of tries is checked (429 when used up).
3. The `sid` cookie is looked up in `sessions`.
4. Endpoints marked public go ahead. Others need a session (401), and owner endpoints need the owner role (403).

| Status | Message | When |
|---|---|---|
| 403 | Request from another website refused | Changed from another website |
| 401 | Please sign in | No session |
| 403 | Only the owner can do that | A customer calls an owner endpoint |

## Database tables
| Table | Read | Changed |
|---|---|---|
| `users` | Sign-in, codes, every signed-in request | Added at sign-up. Updated when a code is sent, tried or used, and when a password changes |
| `sessions` | Every request with a cookie | Added at sign-in. Deleted at sign-out; all of a person's rows are deleted after a password reset |
| `addresses` | Listing | Added and deleted by their owner |
| `outbox` | | Emails are added through the notifications module |

Passwords are stored as scrypt hashes. Session tokens and codes are stored only as SHA-256 hashes. Expired `sessions` rows are ignored but nothing deletes them.
