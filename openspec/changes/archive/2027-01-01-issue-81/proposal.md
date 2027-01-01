## Why

One damaged record makes the whole vault impossible to open, so the user cannot even restore a backup. The vault should open with everything readable, say how many records are damaged, and accept a restore.

## What Changes

- Opening a vault skips records that cannot be read and shows how many were skipped.
- A restore works in such a vault and clears the notice.

## Capabilities

### Modified Capabilities
- `vault-access`: opening a vault with damaged records.
- `backups`: restoring into a vault with damaged records.

## Impact

Browser code that reads the vault (`web/src/lib/vault.ts`) and the screens (`web/src/App.svelte`).
