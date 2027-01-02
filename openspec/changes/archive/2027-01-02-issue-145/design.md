## Approach

A function in `web/src/lib/vault.ts` returns the last price of a unit before a date: the latest rate of the unit up to that date, with the day its run of equal rates began (walking back while the rate is equal). The rate effects in `App.svelte` use it as the proposal for named units after the recorded rate of that date. `rateNote` shows its day. For units with a market, it shows the last rate and its day as a reference only while the market rate is missing or failed.
