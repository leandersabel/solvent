## Why

Whoever controls the database can remove a record or put back an earlier version of it, and the user sees a wrong net worth without any message. `product.md` requires that a recorded value never changes without the user seeing it.

## What Changes

- Each vault keeps an encrypted list of its records with their versions. The browser compares it with the records the server sends and says how many are missing, were added or were replaced by earlier versions.
- Every change to a record is stored together with the new list, or not at all. Two devices that save at the same time do not look like an attack.
- A vault that has no list yet gets one the next time it is opened.
- A restore replaces the list with the restored records.
- The README says that bringing back a complete earlier state of the whole vault stays unnoticed. The comment on `openRecord` says what is true.

## Capabilities

### New Capabilities

### Modified Capabilities

- `vault-access`: the notice about missing, added and replaced records, the list kept with the vault, and the larger body for saving one record with the list.
- `backups`: a restore leaves the vault with a list that matches its records.

## Impact

Server: a list column on accounts, the record routes, the register and restore routes. Browser: `vault.ts`, `api.ts`, `backup.ts`, `App.svelte`. README.
