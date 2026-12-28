## Why

People own things in several currencies, in metals and in units nobody trades, and need one total. Today every holding is in the main currency. Issue #7 adds units, rates and proposed market rates.

## What Changes

- A holding is measured in a currency, a metal (gold also in grams) or a unit the user names.
- Every value outside the main currency is saved with a rate for its date. Net worth, assets and debts count the converted values.
- When the user records or changes something, Solvent proposes the market rate of that date for every currency and metal in the vault, shows its day, and lets the user change it.
- When the user changes anything on a recorded date, missing rates are looked up. Where the user typed a rate and a market rate exists, Solvent asks whether to use it.
- The server fetches the rates, so sources see the server. It is asked for a date only.
- A nightly check that each rate source still answers in the expected form.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `holdings`: units, rates and proposed rates.
- `net-worth`: totals count values converted into the main currency.

## Impact

Server: a rate route and a record type for rates. Browser: units, rate fields and conversion. `make nightly`: a source check.
