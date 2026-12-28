## Context

The vault is encrypted in the browser; the server only stores records. Rates therefore live in the vault as records, and the server only relays market data.

## Decisions

- **Unit.** A holding stores `unit`: a currency code, a metal code (`XAU`, `XAG`, `XPT`, `XPD`, per troy ounce, or `XAU-g` and so on, per gram) or `named:<name>`. A holding without `unit` is in the main currency.
- **Rate records.** A new record type `rate` holds `{unit, date, rate}`: what one unit is worth in the main currency on that date. One record per unit and date, shared by all holdings of that unit. A value outside the main currency always has the rate record of its date.
- **Relay.** `GET /api/rates?date=YYYY-MM-DD` needs a session and takes nothing but the date. It returns, for every currency and metal the sources know, the amount of that unit per 1 EUR and the day the source's figure is for. The browser computes the rate in the main currency, with exact integer arithmetic. The request cannot tell what or how much the user holds.
- **Sources.** Frankfurter (ECB reference rates, `api.frankfurter.dev`) for currencies, and the `@fawazahmed0/currency-api` dated files on jsDelivr for metals. Both are free and need no key. A failure of either leaves its rates out; the route answers with what it has. The grams of a troy ounce are 31.1034768.
- **When to look up.** Only while the user records: opening the update form, changing its date, choosing a non-main unit or a date when adding, and correcting a value. Never when only viewing.
- **Existing rate versus market rate.** A rate field starts with the recorded rate of that unit and date if there is one, else with the market rate. If both exist and differ, the field keeps the recorded rate and offers a button "Use market rate". Nothing is replaced without the user.
- **Failed lookup.** The rate fields stay empty with a notice; the user types the rates and records anyway.
- **Test seam.** Scenario tests answer `/api/rates` in the browser. Server tests replace the fetch function. `scripts/check-sources.py`, run by `make nightly`, contacts the real sources.
