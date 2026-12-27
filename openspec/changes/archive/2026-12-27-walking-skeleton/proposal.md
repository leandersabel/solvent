# Proposal

## Why

Solvent has an approved product description and no code. A thin version that runs end to end proves the stack, the encryption and the delivery path before features are added.

## What Changes

- A person with an invite link creates a vault, signs in, locks it and opens it again.
- The user adds a holding in the main currency with a value for a date.
- The main screen shows the net worth with assets and debts.
- The server stores only encrypted vault contents.
- The project gains its toolchain, checks, scenario tests and container image.

Administrator accounts, sign-in limits, idle lock, rates, metals and named units, dimensions, the chart, backups and corrections are left to later changes. This version is not released.

## Capabilities

### New Capabilities

- `vault-access`: creating a vault by invite, opening it, locking it and keeping it unreadable to others.
- `holdings`: what a user owns or owes, and the values recorded for it.
- `net-worth`: the total of all holdings and how it is shown.

### Modified Capabilities

None.

## Impact

New server, browser app, database, scenario tests, `mise.toml`, `Makefile` targets and container image. No existing code or data is affected.
