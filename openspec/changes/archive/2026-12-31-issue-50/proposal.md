# Proposal

## Why

Updating all holdings lets the user pick any date but shows nothing of what is already recorded for it, and saving overwrites it silently. Everything entered for one date should be a recording: one thing the user can see, open, change and delete, so that no recorded value is overwritten without the user seeing it (`product.md` requirements 8, 12 and 23).

## What Changes

- Everything recorded for one date becomes a recording, derived from the values and rates the vault already holds. No conversion of vaults or backups.
- "Update all holdings" becomes "Record values" on Overview and Holdings. It opens a new recording for today, or today's recording if there is one.
- The recording screen shows a list of recordings (newest first, with net worth and change), the form, the resulting net worth and the rates side by side on a computer.
- A new recording starts from the last values, shown in gray; an "Unchanged" button or Enter in the field records a gray value as it is.
- Recorded values can be changed or cleared; the date of a whole recording can be moved; a recording can be deleted.
- The calendar marks days that have a recording. Typing into a date that has a recording shows the recorded values beside the typed ones.
- Unsaved changes are never dropped silently: Solvent asks to save or discard.
- The resulting net worth is the net worth on the date of the recording, with the change from the recording before.

## Capabilities

### New Capabilities

### Modified Capabilities
- `holdings`: updating all holdings becomes recording values, with the list of recordings, gray last values, clearing, moving, deleting and unsaved changes; resulting net worth, tab order and untouched holdings follow.
- `screens`: "Record values" replaces "Update all holdings"; the recording screen is laid out for a computer and a phone.
- `net-worth`: scenarios that start "updating all holdings" now start a recording.
- `dimensions`: one scenario that mentions the update form now mentions the recording.

## Impact

- `web/src/App.svelte` (update screen replaced by the recording screen), `web/src/lib/update.ts`, `web/src/lib/vault.ts` (saving, moving and deleting a recording), `web/src/lib/DateField.svelte` (marked days), a new `web/src/lib/recordings.ts`.
- Scenario tests in `tests/scenarios/` that use the update form.
