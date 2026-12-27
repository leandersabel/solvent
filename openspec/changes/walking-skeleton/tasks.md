# Tasks

## 1. Toolchain

- [x] 1.1 Declare the toolchain in `mise.toml` with lockfiles for server and web, and verify `mise install` and both dependency installs succeed
- [x] 1.2 Define every `Makefile` target and verify `make check` runs each linter, scanner and unit test

## 2. Server

- [x] 2.1 Serve the built app with security headers from Flask and verify with pytest
- [x] 2.2 Add the database schema and the `solvent invite` command and verify with pytest that a token is stored hashed and expires
- [x] 2.3 Add registration, salt, sign-in and sign-out and verify with pytest that unknown and known usernames answer alike
- [x] 2.4 Add reading and writing encrypted records and verify with pytest that accounts cannot reach each other's records

## 3. Browser

- [ ] 3.1 Add key derivation, wrapping and record encryption and verify with Vitest that a moved or altered record fails to open
- [ ] 3.2 Add exact money arithmetic and formatting and verify with Vitest
- [ ] 3.3 Build the screens for creating, opening and locking a vault and verify the `vault-access` scenarios pass
- [ ] 3.4 Build the main screen with adding a holding and the net worth and verify the `holdings` and `net-worth` scenarios pass

## 4. Delivery

- [ ] 4.1 Build the container image, running without root, and verify the path from invite to net worth works in it
- [ ] 4.2 Fill in the Project section of `AGENTS.md` and `README.md` and verify each documented command runs as written

## Workflow follow-up

- Verify with a fresh reviewer, then archive the change and merge it into main.
