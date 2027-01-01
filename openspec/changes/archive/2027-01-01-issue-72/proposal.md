## Why

`product.md` requires OWASP ASVS 5.0.0 level 2. The security log misses most events the log items ask for, has no time, and writes usernames as they came, so a line break in a name forges entries.

## What Changes

- The server logs sign-ins, password changes, refused rights, invites, account creation and removal, requests without the request header, and failed rate lookups.
- Every entry starts with its time in UTC.
- Every name in an entry is written escaped, and usernames with control characters are refused.

## Impact

`server/solvent/limits.py`, `app.py`, `rates.py`; the administration spec.
