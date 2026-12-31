# Design

## Context

A vault stores values per holding and rates per unit and date, as separate encrypted records. There is no record for a recording. See proposal.md for why. Vaults and backups that exist today must keep working without a conversion, so a recording is derived, never stored.

## Goals / Non-Goals

**Goals:**
- Derive recordings from existing values and rates and build the recording screen on them.
- Keep every write explicit: nothing is replaced or removed before the user saves, moves or deletes.

**Non-Goals:**
- A new record type, a server change or a vault format change.
- Guarding the browser's back button or a lock against unsaved input beyond what exists today, except that the back button leads through the same save-or-discard question.

## Decisions

- **A recording is the set of dates with at least one value.** `web/src/lib/recordings.ts` lists the dates newest first, the net worth on each date (`netWorthOn`, as Overview) and the change from the recording before, computed from the figures as shown like `changeOver`. The rates of a recording are the rates of that date. A rate without a value on its date belongs to no recording. Alternative: a stored recording record. Rejected: needs a conversion and a second source of truth.
- **Resulting net worth.** `resultingNetWorth` takes the date of the recording, the typed values, the set of cleared holdings and the rates. It applies them to a copy of the vault and returns the net worth on that date and its change from the latest recording before that date (none when there is none). Entries for the date replace the holding's value of that date; a cleared holding loses it.
- **Gray values.** A field with no text shows the latest value before the date as its placeholder, with the date and age in the row. "Unchanged" and Enter write that value into the field, so a confirmed value is an ordinary entry. The buttons have `tabindex="-1"`.
- **Form state.** The form keeps the typed text per holding, the typed rates and the date. Opening an existing recording fills the text with the recorded values; `base` keeps them to tell what changed. Unsaved changes are any difference from `base` or any typed rate. A new recording has an empty `base`.
- **Saving.** `saveRecording` in `vault.ts` saves rates, writes values that are new or differ from the recorded one, and removes the values of cleared holdings, in that order. A failure leaves the form as it is. Clearing is only possible in an existing recording; in a new recording on a date that has one, holdings left empty keep their recorded value.
- **Moving.** `moveRecording` writes new rate records for the new date, then moves every value by writing it with the new date and a higher version, then removes the old rate records. A failure in between leaves duplicates that do no harm and can be retried. The UI chooses the rates: a recorded rate that differs from the market rate of the old date was typed and moves unchanged; any other takes the market rate of the new date, or stays when the lookup fails.
- **Deleting.** `deleteRecording` removes the values of that date and the rates of that date.
- **Lookups.** An existing recording makes no lookup until something in it changes; a new recording looks up as before. Every lookup carries only a date.
- **Calendar.** `DateField` gets a set of marked days, drawn with a dot and a visually hidden "has a recording", and a callback for a picked day. Only the calendar calls it, not typing.
- **Unsaved changes.** Navigation from the recording screen goes through one function that asks "Save", "Discard" or "Keep editing" when there are unsaved changes and then runs the pending action. The browser's back button uses it by restoring the address before asking.
- **Layout.** A three-column grid on a computer (list, form, net worth and rates) and a stack on a phone, with the list in a `<details>` that is closed on a phone and open on a computer. The existing sticky net worth and buttons stay.

## Risks / Trade-offs

- [Net worth per recording costs a pass over all values per date] → Computed once per list rebuild; vaults are small. Measure if the list lags with years of monthly recordings.
- [A move interrupted halfway] → Order of writes above; the user can repeat the move.
- [Orphan rates after clearing a whole holding's value] → Harmless: a rate without a value is ignored and returns when a value is recorded for that date, as "Rate kept for the date" describes.
