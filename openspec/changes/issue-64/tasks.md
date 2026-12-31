# Tasks

## 1. Trusted proxy addresses

- [ ] 1.1 Add the scenario tests for the delta of `vault-access`, written by a test subagent from the spec alone; verify the new ones fail
- [ ] 1.2 Add `TRUSTED_PROXY_ADDRESSES`, read the forwarded header only from those peers, and warn at most once a minute otherwise, with a unit test in `server/tests/test_limits.py`; verify `make check` passes
- [ ] 1.3 Set the new setting in `web/playwright.config.ts` for the proxy scenarios; verify the scenario tests pass

## 2. Documentation

- [ ] 2.1 Explain in `README.md` and `truenas/app.yaml` the settings `TRUSTED_PROXY_ADDRESSES` and `TRUSTED_PROXY_HOPS`, that only the proxy should reach the port, and what the sign-in limits do to a username or connection; verify by reading both files
