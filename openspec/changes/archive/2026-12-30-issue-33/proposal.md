## Why

`product.md` (requirements 13 and 14) says Overview charts assets above zero, debts below zero and the net worth between them. The living spec still has a plain net worth line and separate figures for assets and debts.

## What Changes

- Overview shows one chart: assets as an area above zero, debts as an area below, the net worth as a bold line ending in a dot.
- Assets, Net worth and Debts are labelled at the right end of the chart with their current figures and never overlap.
- Debts are written with a minus sign everywhere.
- The separate assets and debts figures leave Overview.
- Dates are marked below the chart, with some written out.
- The chart on Overview leads to Over time, which keeps the split, the table and stepping through the dates.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `screens`: content of Overview.
- `net-worth`: totals, chart of net worth, and the chart's keyboard and colour rules.

## Impact

Overview in the web app, the figures of debts, and the scenario tests of both capabilities.
