# identity

**Tables:** `users`, `sessions`, `addresses`.
**Endpoints:** `/auth/{register,verify,resend,login,forgot,reset,logout,me}`, `/addresses`.

- Passwords are hashed with scrypt; session tokens and emailed codes are stored only as SHA-256.
- A code lasts 10 minutes and allows 5 tries. Resetting a password ends every session.
- Sessions are httpOnly, SameSite=Lax cookies for 30 days. Changes from another origin are refused.
- Sign-up and "forgot password" reply the same way whether or not the account exists.
- In 15 minutes each sign-in action allows 10 tries per email and 30 per client address.
- Every endpoint needs a session unless marked public; `/owner/*` needs the owner role.
