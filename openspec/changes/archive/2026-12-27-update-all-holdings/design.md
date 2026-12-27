# Design

## Context

The server stores opaque encrypted records per account and only accepts puts. The browser keeps only the latest value per holding. See proposal.md.

## Decisions

- **Vault model:** each holding keeps all its values (one per date). The current value is the latest by date. Putting a value for a date that already has one replaces that record with a higher version, so there is one value per holding and date.
- **Archiving:** the holding record gains an `archived` date. An archived holding counts as zero in the net worth and shows in a separate archived list with its history. No zero value is written, so earlier values and the entered values stay untouched.
- **Rename:** the holding record is rewritten with a higher version. Values are unchanged.
- **Deleting:** `DELETE /api/records/<id>` removes one record of the signed-in account. Deleting a holding deletes its value records first and the holding record last, so a failure midway leaves a holding the user can delete again.
- **Update all:** one form with a date and one input per active holding showing the last value and date. Only filled inputs are saved. Empty rows are skipped silently.
- **Correcting:** a holding's history lists its values; editing starts with the stored value text, removing deletes that value record. Removing the last value of a holding leaves the holding without a value, shown without a figure.

## Risks / Trade-offs

- Many sequential puts for an update of many holdings → acceptable for a small group; nothing is shown as saved until all puts succeed, and a failure keeps the input.
