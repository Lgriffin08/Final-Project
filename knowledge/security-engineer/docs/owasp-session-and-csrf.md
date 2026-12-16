# OWASP: sessions and CSRF

Sources:
- https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html
- https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html
(read 2026-12-16)

Sessions:
- Session IDs need ≥ 64 bits of entropy from a CSPRNG. OWASP recommends ≥ 128 bits for self-made tokens.
- Cookie attributes: `Secure` (HTTPS only), `HttpOnly` (mandatory: blocks script access to the cookie through XSS), `SameSite` (Strict or Lax), narrow `Path`, and no `Domain` (a Domain attribute shares it with subdomains).
- Enforce idle and absolute timeouts on the server, not just via cookie `Max-Age`.
- Regenerate the session on login. Invalidate it on logout.

CSRF:
- For modern browsers, Fetch Metadata (`Sec-Fetch-Site`) plus fallbacks can block cross-site state-changing requests.
- Stateless apps: use the **signed** double-submit cookie bound to the session. The naive double-submit is discouraged.
- API sites without forms can require a custom request header (custom headers force a CORS preflight).
- SameSite cookies help but are not enough alone. Also verify `Origin`/`Referer` against the site's own origin.

Hookline: an HMAC-signed stateless cookie (`SESSION_SECRET`) with `HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=28800` and an `exp` inside the signed payload. Every POST checks `Origin === process.env.URL` and `Sec-Fetch-Site` is `same-origin` when present. Approve also needs a one-time nonce tied to the proposal.
