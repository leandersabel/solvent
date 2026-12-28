# Solvent

A self-hosted net worth tracker. Each person keeps their own vault, encrypted so that only their password in their own browser can read it.

## What the encryption does not cover

- Whoever runs the server can change the code it serves, and that code could capture a password.
- Someone with a copy of the database or a backup can guess passwords for as long as they like. Only the strength of the password protects against that.
- The server sees when someone signs in, how many records a vault holds and how large they are. Someone who controls the server can also delete records.

## Running it

Build the image with `docker build -t solvent .` and start it with a secret and a volume for the database:

```sh
docker run -d --name solvent -e SOLVENT_SECRET=choose-a-long-random-string \
  -e SOLVENT_BASE_URL=https://solvent.example.com -v solvent:/data -p 8000:8000 solvent
docker exec solvent solvent admin
```

The second command prints the invite link of the first administrator, and only while no administrator exists. Open it to create the administrator account. An administrator holds no vault. They create invite links for users and for other administrators on the administration screen, see the open ones and call one back, and remove any account after confirming that this destroys its vault. The last administrator cannot be removed. `docker exec solvent solvent invite` prints a user invite link on the machine. Serve Solvent over HTTPS, because the session cookie is `Secure`.

## Layout

- `openspec/product.md` says what the product owner wants.
- `openspec/specs/` says how Solvent behaves.
- The open issues labeled `ready` are what is approved and not built yet. Suggestions and bug reports are welcome as issues.
- `AGENTS.md` says how agents build it.

## Sign-in limits

Settings, all optional: `SOLVENT_USER_LIMIT` (10), `SOLVENT_USER_WINDOW` (900 s), `SOLVENT_USER_LONG_LIMIT` (20), `SOLVENT_USER_LONG_WINDOW` (3600 s), `SOLVENT_ADDRESS_LIMIT` (30), `SOLVENT_ADDRESS_WINDOW` (900 s), `SOLVENT_LOCK_SECONDS` (900 s). Set `TRUSTED_PROXY_HOPS` to the number of reverse proxies in front of Solvent so the client is read from `X-Forwarded-For`.
