# Proposal

## Why

Archiving a holding takes one click and nothing undoes it. A wrong click, or an account used again later, leaves a backup as the only way back. Issue #150; `product.md` item 7 already states it.

## What Changes

- The screen of an archived holding offers "Undo archive" where "Archive" stands otherwise.
- Undoing makes the holding active again with its whole history, counted as if it had never been archived.
- Neither archiving nor undoing asks for a confirmation.

## Capabilities

### New Capabilities

### Modified Capabilities
- `holdings`: a new requirement for undoing the archiving of a holding.

## Impact

`web/src/lib/vault.ts` (a function that clears the archive date), `web/src/App.svelte` (the button), scenario tests in `tests/scenarios/holdings.spec.ts`.
