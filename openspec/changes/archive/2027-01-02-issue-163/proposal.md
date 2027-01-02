# Proposal

## Why

After the vault is opened again, holdings stand in the order of a random internal number. The user cannot choose how they are sorted. Issue #163; `product.md` item 6 already covers the list of holdings.

## What Changes

- "Sort by" stands beside "Group by" on Holdings, with the choices own order, name and worth. It applies to Holdings and to the recording form and is kept in the vault.
- The own order begins alphabetically, and a new holding joins at the end.
- "Change order" on Holdings shows "Move up" and "Move down" buttons at every row, only with the own order.

## Capabilities

### New Capabilities

### Modified Capabilities
- `holdings`: a new requirement for sorting and for the own order.

## Impact

`web/src/lib/vault.ts` (holding position, sort in the settings record, move function), `web/src/lib/balance.ts` (sorting), `web/src/App.svelte` (choice and buttons), scenario tests in `tests/scenarios/holdings.spec.ts`.
