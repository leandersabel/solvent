## Why

Holdings in the same unit share one rate per date. Correcting that rate in one holding's history, or adding a holding on a date that already has a rate, changes the worth of other holdings without saying so. Item 12 of `product.md` requires that the user sees it.

## What Changes

- While the user edits the rate in the correction of a value and in the form for a new holding, a line beside the rate field names the other holdings that change with it.

## Impact

- Capability `holdings`: new requirement "Rate shared by holdings".
