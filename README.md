# Solvent

A self-hosted net worth tracker. Each person keeps their own vault, encrypted so that only their password in their own browser can read it.

## What the encryption does not cover

- Whoever runs the server can change the code it serves, and that code could capture a password.
- Someone with a copy of the database or a backup can guess passwords for as long as they like. Only the strength of the password protects against that.
- The server sees when someone signs in, how many records a vault holds, what type each one is (holding, value, rate, dimension or settings) and roughly how large it is, in steps of 256 bytes. Someone who controls the server can also delete records, add records or put back earlier versions of them. Each vault keeps an encrypted list of its records with their versions, and the browser compares it with what the server sends. Solvent then says how many records are missing, were added or were replaced by earlier versions. Bringing back a complete earlier state of the whole vault, records and list together, stays unnoticed. So does removing the list: a vault without a readable list gets a new one from its records the next time it is opened.

## Running it

The secret is the only setting. Create one with `openssl rand -base64 32` and keep it: Solvent refuses to start without `SOLVENT_SECRET`, or with one shorter than 32 characters, and says so. Everything else has a default.

With Docker:

```sh
docker run -d --name solvent -e SOLVENT_SECRET=<output of openssl rand -base64 32> -v solvent:/data -p 8000:8000 ghcr.io/leandersabel/solvent:stable
docker exec solvent solvent admin
```

On TrueNAS: Apps, Discover Apps, Custom App, Install via YAML. Paste `truenas/app.yaml`, set `SOLVENT_SECRET`, and install. Then open the app's Shell screen and run `solvent admin`.

`solvent admin` prints the invite link of the first administrator, and only while no administrator exists. Set `SOLVENT_BASE_URL` (for example `https://solvent.example.com`) to have the link start with the address people use. Open it to create the administrator account. An administrator holds no vault. They create invite links for users and for other administrators on the administration screen, see the open ones and call one back, end all sign-ins of an account after confirming, which leaves its vault as it is, and remove any account after confirming that this destroys its vault. The last administrator cannot be removed. `solvent invite` prints a user invite link on the machine. Serve Solvent over HTTPS, because the session cookie is `Secure`.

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

Someone who knows a username can keep that user from signing in by entering wrong passwords on purpose, until they stop. To limit this, let only people you trust reach Solvent (a VPN, or a proxy with its own sign-in) and watch the log for locked usernames. Raising `SOLVENT_USER_LIMIT` makes it harder and guessing easier, so change it only knowingly. An account holds at most 10 sign-ins at once, and a new one ends the one unused longest. For the whole server Solvent runs at most 4 password checks at once and answers 503 to one that waits more than 10 seconds.

## Serving over HTTPS

Solvent can serve HTTPS itself, or stay behind a reverse proxy. Both are optional, and the secret stays the only required setting. Choose at most one way; with both, Solvent refuses to start.

- **Own certificate:** set `SOLVENT_TLS_CERT` and `SOLVENT_TLS_KEY` to the paths of the certificate (with its chain) and its key, for example in a mounted folder. Solvent checks the files every hour (`SOLVENT_TLS_CHECK_SECONDS`) and takes over a renewed certificate without a restart. If the new files cannot be read, it keeps the earlier certificate and the log says why.
- **Let's Encrypt:** set `SOLVENT_ACME_DOMAIN` to your domain. Let's Encrypt needs a public domain that leads to Solvent and can be reached from the internet on port 80, because it checks the domain there. Solvent answers that check on `SOLVENT_ACME_PORT` (80 by default; in the container use `-e SOLVENT_ACME_PORT=8080 -p 80:8080`, because it runs without root rights). Solvent stores the certificate in `/data/tls`, renews it when fewer than 30 days remain, and logs why when it cannot get or renew one. Keep the `/data` volume, because Let's Encrypt limits how often a domain gets new certificates.

Whichever way you choose, the port is then HTTPS only, so publish it as you like, such as `-p 443:8000`.

With a reverse proxy, put Solvent behind one that serves HTTPS with TLS 1.2 or newer and a certificate browsers trust. Give it a hostname of its own, such as `solvent.example.com`, and not a port on a name that other apps share: a browser sends the cookie of one port to every port of the same host, so another app on the same NAS name would receive the session cookie. Publish Solvent's port only to the proxy, for example `127.0.0.1:8000:8000`, so that nobody reaches it without the proxy.

## Outside contacts

The rate lookup contacts two hosts, only when someone records or changes something: `api.frankfurter.dev` for currencies and `cdn.jsdelivr.net` for metals. It follows no redirect. When you choose Let's Encrypt, Solvent also contacts Let's Encrypt (`acme-v02.api.letsencrypt.org`) to get and renew its certificate. That is an outside contact, and Solvent makes it only when you have set `SOLVENT_ACME_DOMAIN`. Solvent contacts no other host.

## The log

Solvent writes its log to standard output, without addresses, passwords, keys or tokens. It names events such as sign-ins, failed sign-ins, locks, password changes, sign-ins ended, invites, accounts created or removed, refused requests and failed rate lookups, with the username where one applies. Solvent keeps no log file and deletes nothing: how long the log lasts is up to Docker or TrueNAS, so set their log rotation to keep it for at least 30 days. The record of wrong passwords that the limits need is kept as keyed hashes and deleted after at most 60 minutes.

## Updates

Dependabot proposes updates of the server and web packages weekly, of the base image daily, and a fix for a known security hole as soon as an advisory exists. Each is tested and merged without delay, and the next nightly build carries it. Pull the new image of your channel within a week of a release that names a security fix, and at least once a month otherwise.

## The data Solvent holds

| Data | How it is protected | What someone with the database sees |
|---|---|---|
| Holdings, values, rates, dimensions, settings | AES-256-GCM in the browser with the vault key | The number of records, the type of each (holding, value, rate, dimension or settings), its version and roughly how large it is |
| List of records | AES-256-GCM in the browser with the vault key | Only its size |
| Vault key | Wrapped with AES-256-GCM by a key that comes from the password | Only the wrapped key |
| Password | Argon2id in the browser, then HKDF-SHA-256; the server stores an Argon2id hash of the proof it receives | A hash that cannot be turned back into the password |
| Username, account id, role, time made | Not encrypted | All four |
| Sign-ins | Only a SHA-256 hash of the token | When each began and was last used, and the account it belongs to |
| Wrong passwords and locks | Keyed hashes of the username and of the connection | A hash and a time, never a readable name or address |
| Invites | Only a SHA-256 hash of the token | The hash, its kind, its expiry and when it was used |

A username has 1 to 64 printable characters, and capital letters do not count. Solvent asks for no email address or phone number and stores no readable IP address.

## Keys and algorithms

- The password goes through Argon2id (64 MiB, 3 passes, 1 lane) in the browser with a random 16-byte salt made when the vault is created. HKDF-SHA-256 splits the result into a master key that stays in the browser and a proof key for the server. The server hashes the proof again with Argon2id.
- A random 256-bit vault key is made in the browser when the vault is created. The master key wraps it, and the wrapped form is stored on the server. Each record is encrypted with AES-256-GCM and a fresh random nonce.
- The browser holds keys in memory only. Locking, leaving the page and closing it delete them. Nothing that opens a vault is stored on the device.
- A password change derives new keys from a new salt and wraps the same vault key anew. Deleting an account deletes its wrapped key and records.
- A backup file is locked with a key from the password by Argon2id and AES-256-GCM.
- `SOLVENT_SECRET` keys the hashes of usernames and connections and the decoy salts for usernames that do not exist. It is never stored in the database. Changing it resets those traces and nothing else.
