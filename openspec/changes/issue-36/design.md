## Context

The update screen lives in `web/src/App.svelte` and keeps its entries in `upValues`, its rates in `upRates` and its date in `upDate`.

## Decisions

- The resulting net worth is a pure function `resultingNetWorth(vault, entries, rates, date, today)` in `web/src/lib/update.ts`. It applies the valid entries and rates to a shallow copy of the vault and calls `netWorthOn` for today, so conversion, archiving and the "no later value" rule match Overview. An entry counts when `parseValue` accepts it and, for a unit other than the main currency, `parseRate` accepts its rate (or the rate is recorded for the date). The change is the difference of the figures as shown, as in `changeOver`.
- "Before" is the net worth today with the recorded values. Its date label is the latest date of the last values.
- Layout is two columns: the table, and an aside with the resulting net worth, the buttons and the rates, sticky from 900px width up. On narrower screens the aside stacks below.
- Tab order follows the DOM, which is the table order. Rows have no other focusable elements; the new-value inputs are the only tab stops before the aside.
