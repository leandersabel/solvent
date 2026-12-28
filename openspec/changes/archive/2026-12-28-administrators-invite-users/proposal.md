## Why

Product requirements 19 to 21 want accounts only by invite, with administrators who invite people and hold no vault, and the first administrator created on the machine Solvent runs on. Today only the machine can create invites, and no administrator exists. This is the first slice of issue 6: the administrator exists and invites users.

## What Changes

- The machine creates the first administrator's invite link, and only while no administrator exists.
- An administrator creates an account from that link with a username and a password. It has no vault and no main currency.
- An administrator signs in and sees an administration screen, not a vault.
- An administrator creates invite links for users, sees the open invites and calls one back.
- The server gives an administrator no vault records.

Later slices: inviting administrators, removing accounts, changing the password, deleting one's own account, and renewing old key derivation parameters.

## Capabilities

### New Capabilities
- `administration`: the administrator account, its sign-in and its management of invites.

### Modified Capabilities
None.

## Impact

Server accounts and invites gain a kind. New API routes for invites. A new administration screen in the browser. A new command `solvent admin`.
