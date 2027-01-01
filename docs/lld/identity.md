# identity

**Tables:** `users`, `sessions`, `addresses`.
**Endpoints:** `/auth/{register,verify,resend,login,forgot,reset,logout,me}`, `/addresses`.

- Passwords are hashed with scrypt; session tokens and emailed codes are stored only as SHA-256.
- A code lasts 10 minutes, allows 5 tries and works only for what it was sent for. Resetting a password ends every session.
- Confirming an email needs the code and the password, so signing up with someone else's address cannot plant a password on their account.
- Sessions are httpOnly, SameSite=Lax cookies for 30 days. Changes from another origin are refused.
- Sign-up and "forgot password" reply the same way whether or not the account exists.
- In 15 minutes each sign-in action allows 10 tries per email, 30 per client address and 300 in all.
- **Deployment:** the website does not pass on the visitor's address, so the per-address limit is off for requests from this machine. A reverse proxy must set (not append to) `X-Forwarded-For`, or only the other two limits apply.
- Every endpoint needs a session unless marked public; `/owner/*` needs the owner role.
