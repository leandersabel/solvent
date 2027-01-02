## Why

Holdings shows a total for each category, but not how the assets are split. The user has to work out, for example, how much is in cash.

## What Changes

- Each category heading on Holdings also shows its share of all assets in percent, beside its total.
- The share is measured against all assets, debts not counted, and has no decimals.
- A share below half a percent shows as "<1%".
- "Not filed" shows its share like any category.
- Single holdings and the list without grouping show no share.

## Capabilities

### Modified Capabilities
- `holdings`: the requirement "Assets grouped by a dimension" also states the share.

## Impact

`web/src/lib/balance.ts` (share of a group), `web/src/App.svelte` (category heading), scenario tests for holdings.
