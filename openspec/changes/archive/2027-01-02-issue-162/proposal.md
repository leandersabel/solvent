# Proposal

## Why

The first dimension groups the assets and the order of the categories decides their place and color, but the user cannot change either order. Issue #162; `product.md` item 6 already covers dimensions.

## What Changes

- Settings offers "Move up" and "Move down" at every dimension and category.
- The order is kept across locking and browsers. New dimensions and categories join at the end.
- Dimensions saved before this change stand in alphabetical order.

## Capabilities

### New Capabilities

### Modified Capabilities
- `dimensions`: a new requirement for the order of dimensions and categories.

## Impact

`web/src/lib/vault.ts` (dimension gets a position, move functions), `web/src/App.svelte` (buttons), scenario tests in `tests/scenarios/dimensions.spec.ts`.
