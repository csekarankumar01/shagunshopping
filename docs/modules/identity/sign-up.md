# Sign up and confirm email

**Screen:** `/signin` (Create an account, then the code screen). **Tables:** `users`, `sessions`, `outbox`.

Examples are real replies, recorded on 2027-01-01 from this code running on the test database with made-up data. Codes and session tokens are replaced with placeholders.

## POST /api/v1/auth/register
Starts an account and emails a 6-digit code. Public.

| Field | Rule |
|---|---|
| `name` | 1 to 60 characters |
| `email` | A valid email; spaces are trimmed and capitals lowered |
| `password` | 8 to 100 characters |

Request:

```http
POST /api/v1/auth/register
Content-Type: application/json

{ "name": "Asha Verma", "email": "asha@example.com", "password": "example-password" }
```

Response `201`:

```json
{ "message": "Check your email for a code" }
```

**Logic**
1. Hash the password.
2. If a confirmed account exists, change nothing. Email "You already have an account" and give the same reply.
3. Otherwise save the account unconfirmed. If an unconfirmed one exists, the newest name and password replace it.
4. Make a code, store its hash (10 minutes, tries set to 0) and queue the email.

| Status | Message | When |
|---|---|---|
| 400 | name: Name is required / email: Enter a valid email / password: Use at least 8 characters | Fields break the rules |

Also 429 after too many tries ([limits](sign-in.md#limits-on-tries)).

**Tables:** reads and writes `users`; adds to `outbox`.

## POST /api/v1/auth/verify
Confirms the email and signs the person in. Public. Takes the password again, so a code can only activate the account its reader signed up for.

Request:

```http
POST /api/v1/auth/verify
Content-Type: application/json

{ "email": "asha@example.com", "code": "123456", "password": "example-password" }
```

Response `200`:

```http
Set-Cookie: sid=<session-token>; Max-Age=2592000; Path=/; HttpOnly; SameSite=Lax

{
  "user": {
    "id": "7cb7ca66-924d-4b72-8995-27bee6970c92",
    "email": "asha@example.com",
    "name": "Asha Verma",
    "role": "customer"
  }
}
```

**Logic**
1. Count the try and check the limit in one step: at most 5 tries, and the code must be under 10 minutes old.
2. The code must match and must have been sent for sign-up, not for a password reset.
3. The password must match the one on the account.
4. Clear the code, mark the email confirmed, and start a 30-day session.

| Status | Message | When |
|---|---|---|
| 400 | code: Enter the 6-digit code | Not six digits |
| 400 | That code is wrong or has expired | Wrong, old or used code, or 5 tries used |
| 400 | The password does not match this code. Sign up again to get a new one. | Someone signed up again with another password |

**Tables:** reads and updates `users`; adds to `sessions`.

## POST /api/v1/auth/resend
Sends a new sign-up code. The old one stops working. Public, **3 times an hour for each email**.

Request:

```http
POST /api/v1/auth/resend
Content-Type: application/json

{ "email": "asha@example.com" }
```

Response `200`:

```json
{ "message": "If that account needs a code, one is on its way" }
```

**Logic:** a code is sent only if the account exists and is unconfirmed. The reply is the same either way. The fourth request in an hour gets 429 "You can ask for 3 codes an hour. Please try again later." (`limits.int-spec.ts`).

**Tables:** reads and updates `users`; adds to `outbox`.
