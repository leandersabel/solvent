## Why

Sign-in must resist guessing and reveal nothing about who has an account (issue #3). Today only one limit per username exists, kept in memory, and it is lost on restart.

## What Changes

- Sign-in refuses a username after 10 wrong passwords within 15 minutes, and for 15 minutes after 20 within 60 minutes.
- Sign-in refuses a connection for 15 minutes after 30 wrong passwords within 15 minutes.
- Refusals look the same for every username.
- A connection is stored only as a keyed hash, and the trace of a failed attempt is deleted once no limit needs it.
- A lock writes one warning to the log.

## Capabilities

### Modified Capabilities
- `vault-access`: limits per username and per connection, refusals that reveal nothing, no readable address kept.

## Impact

Server sign-in, a new table for failures and locks, operator settings. Changing the password and deleting the account do not exist yet; issue #6 must count their wrong passwords toward the same limits.
