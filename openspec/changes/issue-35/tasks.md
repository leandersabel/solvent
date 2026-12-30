## 1. Chart data

- [ ] 1.1 Compute per date the asset bands (by category, not filed last, or one band), the debt bands (three largest, the rest as "Other debts") and the net worth, with a lower-level test; scenarios of "Assets and debts on Over time" and "Chart split by a dimension" pass in data.

## 2. Chart of assets and debts

- [ ] 2.1 Draw the bands above and below zero, the net worth line, the colours, the labels at the right end and the dates, with the split choice starting on the first dimension; scenarios of "Assets and debts on Over time", "Chart split by a dimension", "Colours of the chart" and "Labels of the chart on Over time" pass.

## 3. Net worth only

- [ ] 3.1 Add the switch to the net worth line alone on a fitted, labelled scale; scenarios of "Net worth only" pass.

## 4. Reading and table

- [ ] 4.1 Show every figure when pointing at or stepping to a date, and fold the table away with a column per band and the net worth; scenarios of "Reading a date", "Chart without a mouse" and "Over time" pass.

## 5. Check

- [ ] 5.1 `make check` passes.
