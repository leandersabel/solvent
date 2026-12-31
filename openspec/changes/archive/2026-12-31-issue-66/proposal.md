# Proposal

## Why

A restore resets every record to version 1, so a device that still shows the vault from before the restore holds higher versions and the server accepts what it saves. It can bring back the old main currency or overwrite restored values, and it can add records the restore removed (issue 66).

## What Changes

- After a restore, the server refuses every change from a sign-in that loaded the vault before the restore, until that sign-in has loaded the vault again.
- The refusal is the one for an outdated record, with the status 409.

## Capabilities

### New Capabilities

### Modified Capabilities
- `vault-access`: adds the requirement that a restore outdates every sign-in that loaded the vault before it.

## Impact

Server record routes and the database.
