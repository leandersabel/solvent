## Why

`product.md` requires OWASP ASVS 5.0.0 level 2. Sign-ins and cookies miss items 7.2.4, 3.3.1, 3.3.3, 3.4.1, 3.4.4 and 3.4.6 (issue #71).

## What Changes

- A new sign-in ends the sign-in the browser held and gets a new token.
- A password change gives the current browser a new token and the old token stops working.
- The session cookie is named `__Host-solvent_session`, and the answer that deletes it carries `Secure`.
- Strict transport security includes subdomains.
- Answers the built-in server writes itself, such as 400 and 431, carry the safety headers.

## Capabilities

### Modified Capabilities
- `vault-access`: sign-in replacement, password change, session cookie, safe response headers.

## Impact

`server/solvent/app.py`, `server/solvent/cli.py`, scenario tests, server tests.
