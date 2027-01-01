# Solvent

A self-hosted net worth tracker. Each person keeps their own vault, encrypted so that only their password in their own browser can read it.

## What the encryption does not cover

- Whoever runs the server can change the code it serves, and that code could capture a password.
- Someone with a copy of the database or a backup can guess passwords for as long as they like. Only the strength of the password protects against that.
- The server sees when someone signs in, how many records a vault holds, what type each one is (holding, value, rate, dimension or settings) and roughly how large it is, in steps of 256 bytes. Someone who controls the server can also delete records.

## Running it

The secret is the only setting. Create one with `openssl rand -base64 32` and keep it: Solvent refuses to start without `SOLVENT_SECRET`, or with one shorter than 32 characters, and says so. Everything else has a default.

With Docker:

```sh
docker run -d --name solvent -e SOLVENT_SECRET=<output of openssl rand -base64 32> -v solvent:/data -p 8000:8000 ghcr.io/leandersabel/solvent:stable
docker exec solvent solvent admin
```

On TrueNAS: Apps, Discover Apps, Custom App, Install via YAML. Paste `truenas/app.yaml`, set `SOLVENT_SECRET`, and install. Then open the app's Shell screen and run `solvent admin`.

`solvent admin` prints the invite link of the first administrator, and only while no administrator exists. Set `SOLVENT_BASE_URL` (for example `https://solvent.example.com`) to have the link start with the address people use. Open it to create the administrator account. An administrator holds no vault. They create invite links for users and for other administrators on the administration screen, see the open ones and call one back, and remove any account after confirming that this destroys its vault. The last administrator cannot be removed. `solvent invite` prints a user invite link on the machine. Serve Solvent over HTTPS, because the session cookie is `Secure`.

The container runs as a numeric user that is not root, holds no setuid file, keeps everything but `/data` read-only to that user, and runs one server process with threads, with no container option needed.

## Checking an image

Every image carries a signed proof of the commit and the workflow it was built with. The GitHub CLI checks it:

```sh
gh attestation verify oci://ghcr.io/leandersabel/solvent:stable -R leandersabel/solvent
```

## Layout

- `openspec/product.md` says what the product owner wants.
- `openspec/specs/` says how Solvent behaves.
- The open issues labeled `ready` are what is approved and not built yet. Suggestions and bug reports are welcome as issues.
- `AGENTS.md` says how agents build it.

## Sign-in limits

Settings, all optional: `SOLVENT_USER_LIMIT` (10), `SOLVENT_USER_WINDOW` (900 s), `SOLVENT_USER_LONG_LIMIT` (20), `SOLVENT_USER_LONG_WINDOW` (3600 s), `SOLVENT_ADDRESS_LIMIT` (30), `SOLVENT_ADDRESS_WINDOW` (900 s), `SOLVENT_LOCK_SECONDS` (900 s). 

Behind a reverse proxy, set `TRUSTED_PROXY_ADDRESSES` to the address or network of the proxy (a comma list) and `TRUSTED_PROXY_HOPS` to the number of proxies in front of Solvent (1 when addresses are set). Solvent then reads the client from `X-Forwarded-For`, and only for connections that come from those addresses. Without them every client has the address of the proxy and counts as one connection, and Solvent logs a warning when a forwarded header arrives. Let only the proxy reach port 8000, for example by not publishing it on other interfaces.

The limits apply to anyone who enters wrong passwords: 10 wrong passwords in 15 minutes for one username keep that user from signing in, and from changing their password, for as long as someone goes on, and 30 from one connection refuse that connection. The log names the username or connection that is refused.
