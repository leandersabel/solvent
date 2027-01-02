# Proposal

## Why

A new password is shown as dots and asked for only once. A typo goes unnoticed until the next sign-in, and then nobody can open the vault anymore.

## What Changes

- Creating a vault, creating an administrator and changing a password (user or administrator) ask for the new password twice and accept it only if both entries are the same.
- If they differ, Solvent says so, changes nothing and keeps the other fields as typed.
- Signing in, restoring a backup and confirming an action ask once, as before.

## Capabilities

### New Capabilities

### Modified Capabilities
- `vault-access`: a new requirement for the repeated password when creating a vault and when a user changes the password.
- `administration`: a new requirement for the repeated password when creating an administrator and when an administrator changes the password.

## Impact

`web/src/App.svelte` (forms and their checks) and the scenario tests that fill a new password. No server change: the passwords never leave the browser.
