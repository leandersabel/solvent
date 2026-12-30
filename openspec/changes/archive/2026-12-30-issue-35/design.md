## Decisions

- Chart data lives in `web/src/lib/chart.ts` as pure functions with a lower-level test: for each date, the assets per category (or all assets as one band), the debts one by one (the three largest by the current figure, the rest as "Other debts") and the net worth. A holding counts as an asset or a debt by the sign of its value in the main currency on each date, as on Overview.
- Debts are ranked by their figure on the last date of the period. A debt that is not among the three largest on the last date is folded into "Other debts" on every date, so a band keeps one identity across the chart.
- Band colours come from `categoryColour` and `NOT_FILED_COLOUR` in `balance.ts`, so a category looks the same on Holdings and here. Repeated colours are told apart by the same stripe pattern as on Holdings. Without a split, the single asset band uses the first category colour.
- The chart is SVG drawn by a new component beside `OverviewChart.svelte`, sharing its label-spreading idea; labels sit in HTML next to the right end, spread apart so they never overlap.
- The chart choice (assets and debts, or net worth only) and the split are held in memory only. The split starts as the first dimension.
- Existing test ids on Over time are kept where the meaning stays: `chart`, `chart-readout`, `chart-table`, `chart-mark`. Each band is `chart-band` with its name, each label `chart-label`.
