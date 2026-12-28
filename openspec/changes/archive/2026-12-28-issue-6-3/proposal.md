# Proposal

## Why

Users must be able to change their password and delete their account (issue 6, requirement 4 of `product.md`). Today an account can only end by an administrator removing it, and a password can never change.

## What Changes

- A signed-in user changes their password after entering the current one. The data key is wrapped again under the new password and every other session of the account ends.
- A signed-in user deletes their account after entering their password. Everything in the account goes at once.

## Capabilities

### New Capabilities

### Modified Capabilities
- `vault-access`: adds changing the password and deleting the account.

## Impact

Two new server routes that check the current password behind the sign-in limits, a route that returns the account's own salt and wrapped key, an account screen in the browser, and the matching browser functions.
Renewing old key derivation parameters is left for a later slice.
