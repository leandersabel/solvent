## Why

A user can end other sign-ins only by changing the password, and an administrator can only remove a whole account, which destroys its vault. `product.md` requires OWASP ASVS 5.0.0 level 2, and asks that the user sees the sign-ins open on their account and ends any or all of them, and that an administrator ends all sign-ins of an account without touching its vault.

## What Changes

- Settings lists the open sign-ins of the account with the time each began and marks the current one. It names no device, address or browser.
- The user ends one sign-in or all of them after entering the password, under the same limits as signing in.
- The administration screen gives each account "End all sign-ins", with a confirmation, and shows no count.
- An ended sign-in locks its vault on its next contact with the server.
- Ending sign-ins is written to the log.

## Capabilities

### New Capabilities

### Modified Capabilities

- `vault-access`: the list of open sign-ins and ending them.
- `administration`: ending all sign-ins of an account, and its log entry.

## Impact

Server: routes `GET /api/sessions`, `POST /api/sessions/end` and `DELETE /api/accounts/<id>/sessions`. Browser: `api.ts`, `vault.ts`, `App.svelte`. README.
