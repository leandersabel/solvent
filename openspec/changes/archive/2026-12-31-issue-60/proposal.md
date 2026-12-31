## Why

Requests that cost the server much time, memory or disk, before and after sign-in, can make it unusable for everyone (OWASP ASVS 5.0.0 2.4.1, 15.1.3, 15.2.2). Four paths do: creating an account hashes a password before the invite is checked, request bodies have no useful limit, rate lookups have no limit and no cache, and changing existing records can grow an account past its size limit.

## What Changes

- An invalid invite is refused with 403 before any password hashing, and hashing waits for a free slot without holding up other requests.
- Request bodies have a size limit per route; only saving the records of a signed-in account may be large.
- Rate lookups are remembered for a while, and fewer run at once than the server has threads.
- A changed record counts at its new size toward the 32 MiB limit.

## Impact

Server only: `server/solvent/app.py`, `server/solvent/rates.py`, `server/solvent/cli.py`. The spec `vault-access`.
