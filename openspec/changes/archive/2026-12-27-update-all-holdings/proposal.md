# Proposal

## Why

The main use of Solvent is the monthly update of all holdings, which must take a few minutes at most. Today a user can only add a holding with one value.

## What Changes

- Update all holdings on one date in one pass, with each last value and its date in view.
- Record a value for any past date, including dates before a holding was added.
- Correct or remove any recorded value, starting from the value as entered.
- Rename, archive and delete holdings.
- Holdings the user gave no value are left alone, without count, flag or reminder.

## Capabilities

### New Capabilities

### Modified Capabilities
- `holdings`: new requirements for updating all holdings, recording values, correcting values, renaming, archiving and deleting.

## Impact

- Web app: holdings screen, vault model with value history.
- Server: records can be deleted.
