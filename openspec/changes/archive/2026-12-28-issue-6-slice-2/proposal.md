## Why

Issue 6 wants administrators to invite and remove people. Administrators can invite users today, but they cannot invite another administrator or remove an account, so the first administrator can never hand over and a person who leaves keeps a vault.

## What Changes

- An administrator creates an invite link for another administrator.
- Open invites of both kinds are listed and can be called back.
- An administrator sees the accounts and removes any of them after confirming that this destroys the vault.
- The last administrator cannot be removed.

Later slices: changing the password, deleting one's own account, and renewing old key derivation parameters.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `administration`: inviting administrators, listing open invites of both kinds, removing accounts.

## Impact

Invite routes take a kind. New account routes for administrators. The administration screen gains an administrator invite, an account list and a removal confirmation.
