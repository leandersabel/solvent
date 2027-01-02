# Proposal

## Why

A new holding can only be filed after it is saved: the user adds it, opens it and chooses its categories there. Issue #152; `product.md` item 6 already covers filing holdings.

## What Changes

- The form for adding a holding offers one choice of category per dimension, with "Not filed" chosen at the start.
- Without dimensions the form stays as it is.

## Capabilities

### New Capabilities

### Modified Capabilities
- `dimensions`: a new requirement for filing a holding while adding it.

## Impact

`web/src/App.svelte` (the add form), `web/src/lib/vault.ts` (`addHolding` takes the filing), scenario tests in `tests/scenarios/dimensions.spec.ts`.
