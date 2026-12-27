# Design

## Context

See `proposal.md` for motivation. The stack is fixed in `product.md`.

## Goals / Non-Goals

**Goals:** one process, one database file and one image. Record formats that later changes can extend without re-encrypting a vault.

**Non-Goals:** sign-in limits, idle lock, administrators and rates. The image is not published before sign-in limits exist.

## Decisions

- **Layout.** `server/solvent/` is the Flask package, `web/` the Svelte app built by Vite into static files Flask serves, `tests/scenarios/` the Playwright scenario tests. A single origin keeps the content security policy at `'self'`, plus `'wasm-unsafe-eval'` for Argon2id.
- **Keys.** Argon2id (64 MiB, 3 iterations, parallelism 1, 128-bit salt) in a worker, split by HKDF-SHA256 into a Master Key and an Auth Key. The server stores an Argon2id hash of the Auth Key and refuses one that is not strict base64 of exactly 32 bytes. A random data key per vault encrypts records with AES-256-GCM with a fresh 96-bit nonce each time, and is wrapped by the Master Key. The server hands out a wrapped key only after that account signed in. WebCrypto has no Argon2id, so the WASM package `argon2id` supplies it.
- **Binding.** Additional authenticated data is account id, record type, record id, schema version and version, joined by `0x1f`. A moved, swapped or rolled-back record then fails to decrypt. The browser generates the account id, so records can be bound before registration.
- **Records.** One encrypted row per record: `settings`, `holding` and `value`. One blob per vault was rejected, since every edit would rewrite all history.
- **Money.** Values are decimal strings in the record and `BigInt` minor units scaled by their decimals in arithmetic. Floating point loses cents.
- **Unknown usernames.** The salt request answers with a salt derived by HMAC from the username under the server secret, and sign-in verifies against a decoy hash, so both cases cost the same.
- **Sessions.** Server-side rows with a hashed random token, in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie, valid 12 hours. State-changing requests require the header `X-Solvent-Request: 1`, live under `/api/`, and no CORS headers are sent.
- **Invites.** `solvent invite` prints a link. The token has 256 random bits, travels in the fragment of the link so that no log records it, is stored hashed, expires after 7 days and is used up in the transaction that creates the account.
- **Password strength.** zxcvbn score 3 or higher in the browser. The server cannot check it, since it never sees the password.
- **Pages.** The content security policy refuses everything by default, with no `unsafe-inline`, no `unsafe-eval` and `frame-ancestors 'none'`. Responses carry HSTS, and vault pages `Cache-Control: no-store`. Decrypted text is only ever inserted as text, never as HTML.
- **Storage.** The server refuses a record over 64 KiB, a vault over 50,000 records and an account over 32 MiB. SQLite runs with `secure_delete`. Logs hold time, method, path, status, size and duration, and never an address, a browser name or a token.
- **Look.** A petrol field `#0b3b47` holds the net worth, with secondary text in `#b9d6dc`. Holdings sit on white below it. The main action is a pill button in `#a9e3ea` with text in `#07303a`. The typeface is Hanken Grotesk, served by Solvent itself, with weight 300 for the net worth.
- **Checks.** Ruff, mypy, pytest, ESLint, Prettier, svelte-check, Vitest, Playwright, gitleaks, osv-scanner and Semgrep, with versions pinned in `mise.toml` and lockfiles.

- **Screen contract.** Scenario tests find things by accessible name. Fields: "Username", "Password", "Main currency" (a select with option values such as `CHF`), checkbox "I understand that a lost password cannot be recovered", "Name", "Value", "Date" (a date input). Buttons: "Create vault", "Open vault", "Lock", "Add holding". Problems appear in an element with role `alert`. The net worth, assets and debts are the elements with test ids `net-worth`, `assets` and `debts`, each holding is an element with the test id `holding` that holds its name, value and date as text. `solvent invite [--expires-in SECONDS]` prints the link, `solvent serve` runs the server with the environment variables `SOLVENT_DB`, `SOLVENT_SECRET`, `SOLVENT_PORT`, `SOLVENT_BASE_URL` and `SOLVENT_STATIC`.

## Risks / Trade-offs

- [Without sign-in limits, passwords can be guessed online] → not published before the change that adds them.
- [Argon2id at 64 MiB is slow on old phones] → parameters are stored per account, so they can change later.
- [JavaScript cannot reliably wipe memory] → keys are non-extractable where possible and references are dropped on lock.
