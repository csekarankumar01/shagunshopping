# Sign in, sign out and sessions

**Screen:** `/signin`, and **Sign out** on `/account`. **Tables:** `users`, `sessions`, `outbox`.

Examples are real replies, recorded on 2027-01-01 from this code running on the test database with made-up data. Codes and session tokens are replaced with placeholders.

## POST /api/v1/auth/login
Public. `email` is a valid email; `password` is 1 to 100 characters.

Request:

```http
POST /api/v1/auth/login
Content-Type: application/json

{ "email": "asha@example.com", "password": "example-password" }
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

The browser keeps the cookie for 30 days. Page scripts cannot read it (`HttpOnly`), and in production it is sent only over HTTPS (`Secure`).

**Logic**
1. Find the account and compare the password. For an unknown email a hash is still computed, so the reply time gives nothing away.
2. If the email is not confirmed, send a new code and answer 403. The website then shows the code screen.
3. Otherwise make a random token, store its hash, and set the cookie.

| Status | Message | When |
|---|---|---|
| 401 | Wrong email or password | Unknown email or wrong password |
| 403 | Confirm your email first. We have sent you a new code. | Right password, email not confirmed |

**Tables:** reads `users` (updates it only to send a code); adds to `sessions`, and to `outbox` for a code.

## GET /api/v1/auth/me
Who is signed in. Public; the website calls it when it opens.

Request (signed in):

```http
GET /api/v1/auth/me
Cookie: sid=<session-token>
```

Response `200`:

```json
{
  "user": {
    "id": "7cb7ca66-924d-4b72-8995-27bee6970c92",
    "email": "asha@example.com",
    "name": "Asha Verma",
    "role": "customer"
  }
}
```

A visitor, or someone whose session has ended, gets 200 with `{"user": null}`.

**Tables:** reads `sessions` and `users`.

## POST /api/v1/auth/logout
Ends this session only. Public, so it is safe to call twice.

Request (signed in):

```http
POST /api/v1/auth/logout
Cookie: sid=<session-token>
```

Response `200`:

```http
Set-Cookie: sid=; Path=/; 

{}
```

**Logic:** delete the session row and clear the cookie. **Tables:** deletes from `sessions`.

## Limits on tries
Register, verify, resend, login, forgot and reset are limited **separately**. Counts are kept in the API's memory, so a restart clears them.

| Counted by | Most tries | In |
|---|---|---|
| Email | 10 | 15 minutes |
| Email, resend only | 3 | 1 hour |
| Visitor's internet address | 30 | 15 minutes |
| Everyone together | 300 | 15 minutes |

- Refusal is 429 "Too many attempts. Please try again in a few minutes." It is checked before the fields are.
- Private addresses are not counted one by one, because they belong to the host or the website, not to a visitor. On the live site this may mean only the email and everyone limits apply; that was not checked.
- Always on in production; off in tests unless asked for.
