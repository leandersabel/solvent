# Tasks

## 1. Recordings from existing data

- [ ] 1.1 Add `web/src/lib/recordings.ts` with the list of recordings (date, net worth, change from the one before), the recorded values of a date and the latest value before a date, with unit tests in `recordings.test.ts`; `make check` unit tests pass.
- [ ] 1.2 Change `resultingNetWorth` in `web/src/lib/update.ts` to the net worth on the date of the recording with cleared values and the change from the recording before; update `update.test.ts`; unit tests pass.
- [ ] 1.3 Add `saveRecording`, `moveRecording` and `deleteRecording` to `web/src/lib/vault.ts`; unit tests with a fake API cover write order, skipping unchanged values and a failure leaving the vault as it was.

## 2. Recording screen

- [ ] 2.1 Replace the update screen in `web/src/App.svelte` with the recording screen: the list of recordings, "New recording", title, rows with gray last values, "Unchanged" and Enter, Tab order; the scenarios of "Recordings", "Opening a recording", "Last values as a start" and "Confirming a gray value" pass.
- [ ] 2.2 Rename "Update all holdings" to "Record values" on Overview and Holdings, opening today's recording if there is one; the scenarios of "Record values" and the changed ones of `screens` pass.
- [ ] 2.3 Save, clear and cancel: "Save values" for new and existing recordings, clearing, after-save behavior, the resulting net worth for the date; the scenarios of "Clearing a value", "Saving a recording", "Resulting net worth" and "Recording values" pass.
- [ ] 2.4 Rates of an opened recording without lookup until a change; the scenarios of "Opening a recording" and "Proposed rates" pass.

## 3. Dates

- [ ] 3.1 Mark recorded days in `DateField.svelte` and open the recording of a picked marked day; the scenarios of "Calendar marks recordings" pass.
- [ ] 3.2 Note and recorded values beside typed ones on a date that has a recording; the scenarios of "Recording on a date that has one" pass.
- [ ] 3.3 "Change date" with the rule for rates and the refusals; the scenarios of "Changing the date of a recording" pass.

## 4. Leaving and deleting

- [ ] 4.1 The save-or-discard question before opening another recording, "New recording", another screen, "Cancel" and the back button; the scenarios of "Unsaved changes" pass.
- [ ] 4.2 "Delete recording" with confirmation; the scenarios of "Deleting a recording" and "Archived holdings in recordings" pass.

## 5. Layout and the rest

- [ ] 5.1 Lay out the recording screen on a computer and a phone; the scenarios of "Recording on a computer" and "Always in reach" pass.
- [ ] 5.2 Check that older vaults and backups list their recordings; the scenario of "Vaults stay as they are" passes. Remove "Update all holdings" and "update form" wording from the README and other files outside the archive, found with `grep -ri "update all\|update form" --exclude-dir=archive --exclude-dir=node_modules .`.
