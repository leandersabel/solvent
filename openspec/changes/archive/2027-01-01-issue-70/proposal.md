## Why

The protection of a password is fixed in the code, so raising it later would lock out every vault and backup. A password with an umlaut can fail on another device. The account is also about to need more than one way to sign in (issue 70).

## What Changes

- The account and the backup file record the password protection their key was made with. The browser refuses protection weaker than the current one.
- A password works however the device writes its characters.
- An account holds a list of ways to sign in, each with a key pair of its own and the vault key stored for it. The password is the only one for now.
- Existing vaults and backups open. An existing vault is converted once, when it is next opened.

## Capabilities

### New Capabilities

### Modified Capabilities

- `vault-access`: password written in different ways, protection recorded and checked, ways to sign in, conversion of existing vaults.
- `backups`: the file records the protection, refuses weaker protection, old files restore.

## Impact

`web/src/lib/crypto.ts`, `vault.ts`, `backup.ts`, `api.ts`, `server/solvent/app.py`, `db.py` and the scenario test helpers that register accounts or read backup files.
