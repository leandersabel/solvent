## Why

After a vault is locked, the page's memory can still hold what was in it. Product requirement: a locked vault MUST be unreadable in the browser. This is the second step of #63, on locking a vault.

## What Changes

- A locked page keeps no holding name or value in memory.
- A password typed to create a vault or change the password is not kept in memory afterwards.

## Capabilities

### Modified Capabilities
- `vault-access`: a new requirement on what memory holds after a lock.

## Impact

`web/src/App.svelte`, `web/src/lib/password.ts`, scenario tests.
