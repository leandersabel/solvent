## Why

Overview and Over time show the change over the period as an amount only. The user has to work out how large it is against the net worth at the start.

## What Changes

- The change line on Overview and Over time also shows the change in percent, such as "+12'400 CHF (+3.1%)".
- The percentage is measured against the net worth at the start of the period, over the whole period, with one decimal.
- If the net worth at the start is zero or negative, only the amount shows.
- Recordings and the history of a holding keep the amount only.

## Capabilities

### Modified Capabilities
- `net-worth`: the requirement "Change over a period" also states the percentage.

## Impact

`web/src/lib/period.ts` (percentage from the figures as shown), `web/src/App.svelte` (change line), scenario tests for net-worth.
