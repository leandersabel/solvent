## Decisions

- The grouping logic lives in `web/src/lib/balance.ts` as pure functions (split by sign, group by dimension, totals) with a lower-level test. The screen only renders.
- A holding is a debt when its last value in the main currency is negative; otherwise an asset. A holding without a value, or whose rate for the date is missing, counts as an asset and shows no main-currency value.
- The chosen dimension is held in memory only and starts as the first dimension. When the chosen dimension is deleted, the first remaining one is used.
- Category colours: `#0b3b47`, `#2b6b7a`, `#5fa3b0`, `#a5d0d8` in the order of the categories in the dimension, `#d9e3e6` for "Not filed". From the fifth category on the colours repeat and a pattern (a different stripe per repeat) tells the categories apart; the heading always carries the category name, so colour is never the only sign. The same colour is used wherever a category is shown.
- Holding rows keep `data-testid="holding"`, so existing scenario tests keep working. The category headings carry `data-testid="group"`, and totals `data-testid="assets-total"`, `debts-total` and `sum-*`.
