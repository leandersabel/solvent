## Why

Over time is where the user sees what drove the net worth, but its split chart subtracts a mortgage from its category, so a flat looks worth less than it is. Product requirement 14 asks for assets above zero, debts below zero and the net worth between them, split by a dimension.

## What Changes

- The chart on Over time stacks the assets by category above zero and each debt below zero, with the net worth as a bold line.
- The user can switch to a chart of the net worth alone, on a scale that fits its values.
- Every band and the net worth are labelled with their current figures; pointing at or stepping to a date shows every figure.
- The table of the chart is folded away until opened and has a column for each band and the net worth.
- The colours of the chart replace the tints and dash patterns used today.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `net-worth`: the split chart, its colours, labels, reading a date and the table.
- `screens`: the content of Over time.

## Impact

`web/src/App.svelte` (Over time), `web/src/lib/chart.ts` and a new chart component in `web/src/lib/`. Scenario tests that read the lines, legend and table of the old split chart.
