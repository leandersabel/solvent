# Proposal

## Why

Solvent locks after five minutes without use, and after unlocking it always opens Overview. The user loses their place, and typed but unsaved values show up only after choosing "Record values" again. Issue #166; `product.md` item 3 already covers locking and unlocking.

## What Changes

- After unlocking, Solvent shows the screen the user left, with the holding or recording that was open and the unsaved input in place.
- This holds after every lock while the page stays open. After closing or reloading the page, and for another account, Solvent opens Overview.
- A holding or recording that no longer exists leads to Holdings or a new recording.
- While locked, the page does not reveal which holding or recording was open. A password typed in Settings is not kept.

## Capabilities

### New Capabilities

### Modified Capabilities
- `vault-access`: "Unsaved input survives a lock" now also returns to the screen; its recording scenario no longer needs "Record values".

## Impact

`web/src/lib/vault.ts` (the sealed draft also holds the screen), `web/src/App.svelte` (stash and restore the screen), scenario tests in `tests/scenarios/vault-access.spec.ts`, and tests that chose "Record values" after unlocking.
