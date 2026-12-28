## Why

The vault cannot be recovered by anyone else, so users need their own copy. Issue 10 asks for downloading the vault as one locked file and restoring it.

## What Changes

- The account screen lets the user download the whole vault as one file locked with the password the vault has at that moment.
- The account screen lets the user restore a file: the whole vault is replaced, main currency included, or nothing changes.
- A file made by an older version restores; a file made by a newer version is refused.
- A file never gives access to an account: restoring needs a signed-in vault and the password of the file.

## Capabilities

### New Capabilities

- `backups`: download and restore of a vault.

### Modified Capabilities

## Impact

The account screen and the vault code in the browser, and one new server endpoint that replaces all records of the signed-in account in one transaction. No new stored data.
