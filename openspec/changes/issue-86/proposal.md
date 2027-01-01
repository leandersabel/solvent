## Why

Solvent needs HTTPS to sign in, but serves plain HTTP, so whoever installs it must first set up a reverse proxy. `product.md` (requirement 22) lets the operator have Solvent serve HTTPS itself.

## What Changes

- The operator can give Solvent a certificate and its key, and Solvent serves HTTPS with them. A renewed certificate file is taken over without a new installation.
- The operator can name a domain, and Solvent gets a certificate from Let's Encrypt for it and renews it by itself.
- Both are optional. Without them, and behind a reverse proxy, Solvent serves plain HTTP as today, and the secret stays the only required setting.
- The log says why a certificate cannot be fetched, renewed or read.
- The README says what Let's Encrypt needs and lists Let's Encrypt as an outside contact.

## Capabilities

### Modified Capabilities
- `installation`: adds serving HTTPS with an own certificate or with Let's Encrypt.

## Impact

Server start-up, the Docker image (extra port), the TrueNAS app definition, the README.
