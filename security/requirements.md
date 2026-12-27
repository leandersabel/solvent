# Security criteria

Tags name the ASVS 5.0.0 requirement a criterion satisfies.

## Keys (KEY)

- KEY-01: THE SYSTEM SHALL derive each account's Master Key and Auth Key in the browser, by Argon2id over the password and a 128-bit per-account salt at 64 MiB, 3 iterations and parallelism 1, then split the output with HKDF-SHA256 into two 32-byte keys under the info strings `solvent/master-key` and `solvent/auth-key`. [V11.4.4]
- KEY-02: THE SYSTEM SHALL NOT send the Master Key to the server, and SHALL store only an Argon2id hash of the Auth Key as the verifier. [V11.4.2]
- KEY-03: WHEN an Auth Key is to become a verifier, as at registration, password change or KDF upgrade, THE SYSTEM SHALL refuse a request whose Auth Key is not strict base64 of exactly 32 bytes with Bad Request and write nothing. [V2.2.1]
- KEY-04: THE SYSTEM SHALL encrypt all vault data in the browser under a random per-vault DEK with AES-256-GCM. [V11.3.2, V11.3.3]
- KEY-05: THE SYSTEM SHALL wrap the DEK under each credential's Master Key and, on each authentication, return at most the wrapper of the credential that just authenticated.
- KEY-06: THE SYSTEM SHALL use a fresh random 96-bit nonce for every encryption, including each re-encryption of an existing record. [V11.5.1]
- KEY-07: THE SYSTEM SHALL bind every record's ciphertext to its slot with additional authenticated data of account id, record type, record id, schema version and version, so that decrypting a relocated, swapped or rolled-back blob fails. [V11.3.3]
- KEY-08: THE SYSTEM SHALL keep the Master Key and the DEK in page memory only, never in `localStorage` or `sessionStorage`. [V14.3.3]
- KEY-09: WHEN a credential's derivation parameters are older than the server's current default, THE SYSTEM SHALL re-wrap the DEK under the current parameters after unlock, without re-encrypting any record.
- KEY-10: WHEN a flow changes the DEK, THE SYSTEM SHALL rewrite every wrapper in the same transaction.
- KEY-11: THE SYSTEM SHALL require a password of enough length and entropy at registration and impose no composition rules. [V6.2.1, V6.2.5]
- KEY-12: THE SYSTEM SHALL derive and send the same way for administrator and vault owner sign-in, with the client discarding an administrator's Master Key, so that nothing on the wire reveals the account's kind.

## Transport (NET)

- NET-01: THE SYSTEM SHALL serve every response over TLS and send HSTS with `includeSubDomains`. [V12.2.1, V3.4.1]
- NET-02: WHERE `TRUSTED_PROXY_HOPS` is N above zero, THE SYSTEM SHALL take the client address as the Nth entry from the right of `X-Forwarded-For` and read no scheme, host, port or prefix from any header. [V4.1.3, V15.3.4]
- NET-03: WHERE `TRUSTED_PROXY_HOPS` is zero, THE SYSTEM SHALL use the TCP peer as the client address and, on the first request carrying `X-Forwarded-For`, log `config.proxy_header_ignored` once at WARNING without the header value.
- NET-04: THE SYSTEM SHALL use the client address for the address limit and nothing else.

## Hardening (HARD)

- HARD-01: THE SYSTEM SHALL send a Content-Security-Policy that refuses everything by default and allows scripts, styles, images, connections and form submissions only to its own origin, with no `unsafe-inline`, no `unsafe-eval`, no `<base>` and `frame-ancestors 'none'`. [V3.4.3, V3.4.6]
- HARD-02: THE SYSTEM SHALL allow `'wasm-unsafe-eval'` for the Argon2id module and nothing broader.
- HARD-03: THE SYSTEM SHALL use Alpine.js in its CSP-safe build.
- HARD-04: THE SYSTEM SHALL render decrypted content with `textContent` or `x-text` only, never `innerHTML` or `x-html`. [V3.2.2, V1.2.1]
- HARD-05: THE SYSTEM SHALL keep sessions as server-side rows of id, token hash, principal, issue time and last activity, with the cookie carrying only a random token signed with `SECRET_KEY`. [V7.2.2, V7.2.3]
- HARD-06: THE SYSTEM SHALL set session cookies `HttpOnly`, `Secure` and `SameSite=Lax`, and expose a session's opaque id but never its cookie value to JavaScript. [V3.3.1, V3.3.2, V3.3.4]
- HARD-07: THE SYSTEM SHALL expire every session 12 hours after issue, absolute and not sliding, for both kinds of account. [V7.3.2]
- HARD-08: WHEN a vault owner stays idle for the configured period, THE SYSTEM SHALL lock, and the idle lock SHALL NOT be switchable off. [V7.3.1]
- HARD-09: THE SYSTEM SHALL serve the vault page with `Cache-Control: no-store` and, on `pagehide`, discard keys and decrypted state as the idle lock does. [V14.3.1, V14.3.2]
- HARD-10: THE SYSTEM SHALL require the header `X-Solvent-Request: 1` on every state-changing endpoint and on `GET /api/export`, serve no CORS headers, place every such route under `/api/`, and answer only `GET` and `HEAD` on every other route. [V3.5.2, V3.5.3]
- HARD-11: WHEN a request is refused, THE SYSTEM SHALL decide its status from the namespace, the header and the session alone:

  | | No header | Header, no valid session | Header, valid session |
  |---|---|---|---|
  | Page | Not Found | Not Found | Not Found |
  | API | Forbidden | Unauthorized | Not Found |

  An unknown path, an unanswered method and a redirectable address are treated as invented, and no refusal redirects or answers Method Not Allowed. [V16.5.1]
- HARD-12: WHEN the salt of an unknown username is requested, THE SYSTEM SHALL return a deterministic decoy salt (HMAC of the normalized username under the server secret) in a constant-time response of the same shape as a real one, with all decoys built when the app is created.
- HARD-13: THE SYSTEM SHALL keep one username space across both kinds of account and put no kind field in any response before a credential is verified.

## Limits (LIM)

PRIV-12 and PRIV-13 hold the lock figures.

- LIM-01: WHEN 10 sign-ins for one username fail within 15 minutes, THE SYSTEM SHALL throttle that username until the oldest failure leaves the window. [V6.3.1]
- LIM-02: THE SYSTEM SHALL check every limit before doing any work on the salt fetch, sign-in, password change and account deletion, and answer a refusal with Too Many Requests, with the same body and headers whether or not the username exists and whatever its kind. [V2.4.1]
- LIM-03: THE SYSTEM SHALL count as a failure only a failed password check on sign-in, password change or account deletion, never a salt fetch, a Bad Request or a request that a limit or the cap turned away.
- LIM-04: THE SYSTEM SHALL write no row for a refused request, so retrying never lengthens a throttle or lock.
- LIM-05: WHEN a sign-in succeeds, THE SYSTEM SHALL delete that username's failure and lock rows and none of its address's.
- LIM-06: THE SYSTEM SHALL store a client address only as a key: the first 16 bytes, in lowercase hex, of HMAC-SHA256 over the canonical address under an HKDF-SHA256 subkey of `SECRET_KEY` with info `solvent attempts address v1`.
- LIM-07: THE SYSTEM SHALL canonicalize an address as its dotted IPv4, an IPv4-mapped IPv6 address as its IPv4, any other IPv6 address as its /64 network, and an unparseable value as the literal `invalid`.
- LIM-08: THE SYSTEM SHALL keep failures and locks in the database so that a restart gives an attacker no fresh budget, record each lock as its own row that holds for the lock's length, and delete rows older than the longest window that reads them at start and once a minute.
- LIM-09: THE SYSTEM SHALL take every limit and the concurrency cap from operator configuration with the stated default, and tests SHALL assert behavior at the configured value.
- LIM-10: THE SYSTEM SHALL run Auth Key verification, real or decoy, behind a concurrency cap with default 4, and a verification SHALL wait at most 10 seconds for a slot before it gets the throttle response. [V15.2.2]
- LIM-11: WHEN a lock trips, THE SYSTEM SHALL log one WARNING line, `auth.lockout scope=username username=<name> lock_minutes=<n>` or `auth.lockout scope=address lock_minutes=<n>`, with the name as a JSON string and no address or address key, and SHALL log nothing for the requests the lock refuses. [V16.4.1]

## Storage (STOR)

- STOR-01: THE SYSTEM SHALL refuse a ciphertext blob over 64 KiB, a vault over 50,000 records and a user over 32 MiB with Content Too Large before the row reaches the database, and these limits SHALL be fixed and not configurable. [V15.2.2]
- STOR-02: THE SYSTEM SHALL generate invite tokens with at least 128 bits of entropy, store them hashed, and make each single-use and time-limited. [V11.5.1]
- STOR-03: THE SYSTEM SHALL write no client address, user agent, referrer or invite token to any table, response or log line. [V16.2.5]
- STOR-04: THE SYSTEM SHALL log each gunicorn access line as exactly time, method, path, status, bytes and milliseconds, set gunicorn's error log to `error`, and replace gunicorn's request error handler with one that logs nothing for an unreadable request and only the exception class otherwise.
- STOR-05: THE SYSTEM SHALL set `PRAGMA secure_delete = ON` on every SQLite connection.

## Supply chain (SUPPLY)

- SUPPLY-01: THE SYSTEM SHALL serve all browser JavaScript and WASM from the app origin at pinned versions and load none from a third-party CDN. [V3.6.1]
- SUPPLY-02: THE SYSTEM SHALL pin every vendored file by SHA-384, verify each file against its hash in tests, and carry the hash as Subresource Integrity on every script tag that loads it. The `argon2id` import inside the KDF worker is the one exception. [V3.6.1]
- SUPPLY-03: THE SYSTEM SHALL limit browser dependencies to `argon2id`, Alpine.js in its CSP-safe build and zxcvbn, and adding one SHALL be recorded as a decision.
- SUPPLY-04: THE SYSTEM SHALL load zxcvbn only on screens that score a password.
