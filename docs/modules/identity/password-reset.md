# Password reset

**Screen:** `/signin` (Forgot password?). **Tables:** `users`, `sessions`, `outbox`.

Examples are real replies, recorded on 2027-01-01 from this code running on the test database with made-up data. Codes and session tokens are replaced with placeholders.

## POST /api/v1/auth/forgot
Emails a reset code. Public.

Request:

```http
POST /api/v1/auth/forgot
Content-Type: application/json

{ "email": "asha@example.com" }
```

Response `200`:

```json
{ "message": "If that account exists, a code is on its way" }
```

**Logic:** if the account exists, store a new code for 10 minutes and queue the email. The reply is the same if it does not. Limited like [sign-in](sign-in.md#limits-on-tries).

**Tables:** reads and updates `users`; adds to `outbox`.

## POST /api/v1/auth/reset
Sets the new password. Public. `code` is six digits; `password` is 8 to 100 characters.

Request:

```http
POST /api/v1/auth/reset
Content-Type: application/json

{ "email": "asha@example.com", "code": "123456", "password": "a-new-password" }
```

Response `200`:

```json
{ "message": "Password changed. Please sign in." }
```

**Logic**
1. Check the code: sent for a reset, under 10 minutes old, at most 5 tries.
2. Save the new password and clear the code. This also confirms the email, since the person could read the inbox.
3. Delete all of the person's sessions, so every device must sign in again.

| Status | Message | When |
|---|---|---|
| 400 | That code is wrong or has expired | Wrong, old or used code, a sign-up code, or 5 tries used |
| 400 | A list of field problems | Fields break the rules |
| 429 | Too many attempts. Please try again in a few minutes. | Limit reached |

**Tables:** reads and updates `users`; deletes from `sessions`.
