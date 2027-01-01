# Proposal

## Why

A password change from a tab whose sign-in another sign-in has replaced must be refused, so that it never alters the account the browser now holds (issue 68).

## What Changes

- The scenario "Replaced sign-in" joins "Changing the password". A user's password change keeps checking which vault the tab has open while an administrator's, who has none, does not.

## Capabilities

### Modified Capabilities
- `vault-access`: adds the scenario "Replaced sign-in" to "Changing the password".

## Impact

`server/solvent/app.py` and the scenario tests.
