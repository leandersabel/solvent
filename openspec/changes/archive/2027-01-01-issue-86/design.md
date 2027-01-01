## Context

Solvent runs under waitress, which cannot speak TLS. Settings are environment variables.

## Decisions

- Settings: `SOLVENT_TLS_CERT` and `SOLVENT_TLS_KEY` (paths), `SOLVENT_ACME_DOMAIN` (domain), `SOLVENT_ACME_DIRECTORY` (defaults to Let's Encrypt production; tests point it at a test server). Setting both ways fails at start.
- With HTTPS chosen, `solvent serve` runs the same Flask app under cheroot (pure Python, threaded, TLS built in) instead of waitress. Waitress stays for plain HTTP, so the proxy setup is unchanged. The safety headers of answers the server writes itself (400, 431) are added in the cheroot path too.
- The server context is rebuilt when the certificate file's modification time changes (checked on a timer); a failing load is logged and the last good context stays.
- Let's Encrypt: an ACME client (`acme` library) answers HTTP-01 on port 80 (`SOLVENT_ACME_PORT`, default 80) while the order runs; certificate and account key are kept in the data folder. A timer renews when fewer than 30 days remain. Failures are logged with the reason and retried.
- Tests use a local ACME test server (pebble) set via `SOLVENT_ACME_DIRECTORY`.

## Risks

A second server path to keep equal to the first; the scenario tests for limits run on plain HTTP only, so unit tests cover the headers in the TLS path.
