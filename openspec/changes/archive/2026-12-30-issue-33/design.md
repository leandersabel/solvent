## Context

Overview and Over time share one chart snippet today. They now differ: Overview draws areas and a line from the assets, debts and net worth per date; Over time keeps the split chart.

## Decisions

- A separate Overview chart component draws the stacked areas from the assets and debts per date, using the sign of each holding's value on that date. It is a link to Over time.
- Per-date assets and debts reuse the net worth calculation, with a filter on the sign of the converted value.
- Labels at the right end are placed by their natural height and pushed apart to a minimum gap, so equal figures stay readable.
- Dates written below the chart are thinned out by available width, always keeping the first and the last.
- Colours: assets `#a5d0d8` at 60 percent, debts white outlined `#5f8d99`, zero line `#0b3b47`, net worth line `#04222a`, 3 pixels wide.
- A debt total is formatted with a leading minus in one helper.
