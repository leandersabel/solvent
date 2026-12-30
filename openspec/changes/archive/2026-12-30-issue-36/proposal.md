## Why

The monthly update is the main use of Solvent. Going through all holdings should be quick and should show right away how the net worth moves (issue #36, requirement 8 of `product.md`).

## What Changes

- Updating all holdings becomes a table: assets first, then debts, each row with name, date and age of the last value, the last value, an empty field for the new value and the unit.
- Beside the table, the net worth that results from the entries and its change from the net worth before, following every entry.
- The rates needed stand beside the table with the day each is for.
- The user tabs from field to field in list order. The resulting net worth, "Save values" and "Cancel" stay in reach on a computer.
- "Back" on this screen becomes "Cancel".

## Capabilities

### Modified Capabilities

- `holdings`: updating all holdings, with the resulting net worth, keyboard order and reach.

## Impact

`web/src/App.svelte` (update screen), a new pure function for the resulting net worth in `web/src/lib/`, scenario tests for holdings and screens.
