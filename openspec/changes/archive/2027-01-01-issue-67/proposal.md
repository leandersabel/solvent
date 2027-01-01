# Proposal

## Why

A backup file seals each record but not the list of records, so a file with a record removed or exchanged for an older one restores without a word. A file with unusable contents is sent to the server before it is read, and after an unclear answer the message can contradict what the server holds (issue 67).

## What Changes

- A backup carries an encrypted list of its records with their versions.
- A restore checks the list against the records, and every record's contents, before it sends anything.
- After an unclear answer, a restore reads the vault again before it says what happened.
- Files made without the list still restore.

## Capabilities

### New Capabilities

### Modified Capabilities
- `backups`: the requirement "Restore is all or nothing" covers missing, exchanged and unusable records and unclear answers; "Download a backup" carries the list.

## Impact

`web/src/lib/backup.ts` and the restore message in `web/src/App.svelte`.
