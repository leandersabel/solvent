# Decided details

Details the product owner has settled that are too fine for `product.md`. Each one moves into the living spec, or into a design file for the look, with the change that builds it, and is then removed here. `specs/` and `security/` hold the remaining details and limits.

## Vault

- Unsaved form input survives a lock and stays unreadable until the vault is opened again.
- Deleting an account removes everything at once and keeps nothing in reserve.

## Holdings

- Gold can be entered in grams or troy ounces.
- A brokerage depot is one figure.
- Filing a holding is optional.
- Archiving sets the holding to zero from the archive date and can be undone.

## Rates

- Recording looks up the rate of every currency and metal in the vault for the recorded date.
- The user sees which day a proposed rate is for.
- When no source answers or nobody publishes a price, the user enters the rate, with the last known one shown for reference.
- Changing anything on a recorded date also fills in the rates that date is missing.
- Where the user typed a rate and a market rate exists, changing something on that date asks whether to use the market rate.

## Figures

- Each figure is rounded on its own. Totals are counted from the exact values.
- Rates and prices keep their decimals.
- Figures align right in columns.
- The chart marks the dates the user recorded something. Its numbers are also available as a table, and it can be used from the keyboard.

## Look

- A petrol field `#0b3b47` holds the net worth and its chart. Holdings sit on white below it.
- Chart tints: `#2b6b7a`, `#4f95a3`, `#84c0ca`, `#c9ebef`.
- Main action: pill button in pale ice blue `#a9e3ea` with text in `#07303a`. Secondary text on petrol: `#b9d6dc`.
- Typeface: Hanken Grotesk, weight 300 for the net worth.
- No screen pans sideways on a phone.
- Every color that carries meaning has a word or an icon that says the same.

## Accounts and backups

- An invite link works once and can expire or be called back.
- The last administrator cannot be removed.
- Sign-in does not reveal which usernames belong to administrators. Repeated wrong passwords lock it for a limited time.
- A backup opens with the password the vault had when it was downloaded.
- Restoring also replaces the main currency.

## Engineering

- Browser code comes only from the user's own server. Outside libraries are few and pinned to exact versions.
- The container protects itself without any container option and does not run as root.
