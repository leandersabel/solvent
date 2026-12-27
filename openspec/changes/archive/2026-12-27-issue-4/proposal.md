# Proposal

## Why

An open vault that is left alone stays readable to whoever reaches the screen next. `product.md` wants it to lock when left idle and when the page is closed or left, and the user must not lose what they were typing.

## What Changes

- An open vault locks after 5 minutes without use. There is no setting to switch this off.
- An open vault locks when the page is closed or left.
- Unsaved input in the holding form survives every lock and is unreadable while locked. It returns when the same vault is opened again in the same page.

## Capabilities

### New Capabilities

### Modified Capabilities
- `vault-access`: adds idle locking, locking on leaving the page and unsaved input that survives a lock.

## Impact

Browser code only: the app shell and the vault module. No server change.
