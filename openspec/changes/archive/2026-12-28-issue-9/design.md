## Context

Dates and numbers are written in one place each today: `format`/`formatUnits` in `money.ts` and the raw `date` strings in `App.svelte`.

## Decisions

- The formats are a `settings` field of the vault (`dateOrder`, `thousands`), sealed like the currency, so the server never sees them. Missing fields mean the defaults.
- `formatUnits` takes the thousands mark; a small `formatDate` and `age` live in a new `lib/display.ts`. Ages count whole calendar days from the local date; from 30 days on they count whole months (30 days each), from 12 months whole years.
- Date inputs and typed numbers keep their current form: the formats are display only.
- The controls sit on the account screen.
