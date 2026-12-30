## Why

The list of holdings is a flat list. The user cannot see what each part of their wealth contributes, nor how assets and debts add up to the net worth. Product requirement 6 asks for a balance sheet.

## What Changes

- Holdings shows assets on the left and debts on the right, each with its total, and below them a sum of assets, debts and net worth.
- Assets are grouped by a dimension the user chooses, or not at all; each category has a heading with its colour and total, and unfiled assets come last under "Not filed".
- Every holding shows its value in the main currency, and below it the value in its own unit when that differs.
- The filing of a holding is no longer shown in the list; the screen of the holding shows it in every dimension.
- Archived holdings stay folded away below the sum.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `holdings`: the list of holdings reads like a balance sheet.
- `dimensions`: filing is shown on the screen of the holding, not in the list.
- `screens`: the content of Holdings.

## Impact

`web/src/App.svelte` (Holdings screen) and a small helper in `web/src/lib/` for the grouping. Scenario tests and their helpers that read filing from the list rows.
