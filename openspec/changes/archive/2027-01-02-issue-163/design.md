## Decisions

- A holding record carries an optional `position`. On opening the vault, holdings sort by position and then by name, so holdings without one stand alphabetically first. A new holding gets the highest position plus one. A move swaps the holding with the neighbor shown beside it in the same list and renumbers all holdings from 0, saving only those that changed.
- The chosen sort is kept in the settings record as `holdingSort` (`own`, `name` or `worth`); a missing value means `own`.
- `sheet()` in `balance.ts` sorts assets and debts with the chosen sort, so groups, Holdings and the recording form share it. Groups keep the order of their categories and sort their holdings within. Worth sorting uses the last saved values converted to the main currency, largest amount first, so the biggest debt comes first among debts; holdings without a worth come last. Name sorting ignores case.
- Moving is by buttons only, which work by keyboard and on a phone.
