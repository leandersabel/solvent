# Solvent

A self-hosted net worth tracker. Each person keeps their own vault, encrypted so that only their password in their own browser can read it.

## What the encryption does not cover

- Whoever runs the server can change the code it serves, and that code could capture a password.
- Someone with a copy of the database or a backup can guess passwords for as long as they like. Only the strength of the password protects against that.
- The server sees when someone signs in, how many records a vault holds and how large they are. Someone who controls the server can also delete records.
- The server learns the main currency, the currencies and metals in a vault, and the date of each rate lookup.

## Running it

Build the image with `docker build -t solvent .` and start it with a secret and a volume for the database:

```sh
docker run -d --name solvent -e SOLVENT_SECRET=choose-a-long-random-string \
  -e SOLVENT_BASE_URL=https://solvent.example.com -v solvent:/data -p 8000:8000 solvent
docker exec solvent solvent invite
```

The second command prints an invite link. Serve Solvent over HTTPS, because the session cookie is `Secure`. It is not meant to be published before sign-in limits exist.

## Layout

- `openspec/product.md` says what the product owner wants.
- `openspec/specs/` says how Solvent behaves.
- The open issues labeled `ready` are what is approved and not built yet. Suggestions and bug reports are welcome as issues.
- `AGENTS.md` says how agents build it.
