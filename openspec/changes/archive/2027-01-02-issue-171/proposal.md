# Proposal

## Why

The form for creating a vault starts with CHF as the main currency and does not say that the choice is final. Someone who overlooks the field gets a vault in the wrong currency and can only start over with a new invite.

## What Changes

- The main currency field starts on "Choose a currency" and the user has to choose a currency before the vault is created.
- Without a choice Solvent asks for one, creates nothing and keeps the other fields as typed.
- One line below the field says: "Everything is converted into this currency. It cannot be changed later."
- The currencies and their order stay as they are.

## Capabilities

### New Capabilities

### Modified Capabilities
- `vault-access`: creating a vault requires an explicit choice of the main currency and says it is final.

## Impact

`web/src/App.svelte` (vault creation form and its check) and the scenario tests that fill the form.
