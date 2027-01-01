# Proposal

## Why

An administrator has no way to change their password. The administration screen offers none and the server refuses the request with `no_vault`, though `product.md` requires users to change their password by giving the current and the new one (issue 68).

## What Changes

- The administration screen offers "Change password" under the rules of a user's password change, without a vault key.
- The server accepts the change from an administrator and ends their other sign-ins.

## Capabilities

### New Capabilities

### Modified Capabilities
- `administration`: adds the requirement "Administrators change their password".

## Impact

`server/solvent/app.py`, `web/src/lib/vault.ts` and the administration screen in `web/src/App.svelte`.
