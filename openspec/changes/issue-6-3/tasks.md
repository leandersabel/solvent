# Tasks

## 1. Server

- [ ] 1.1 `GET /api/account`, `POST /api/account/password` and `DELETE /api/account` in `server/solvent/app.py`, with the checks of the current password behind the limits. Verify: `make check` scenario tests for both requirements pass on the API scenarios.
- [ ] 1.2 Server tests for the password change transaction (sessions, wrapper) and the cascade of a deletion. Verify: `cd server && uv run pytest`.

## 2. Browser

- [ ] 2.1 `rewrapDataKey` in `web/src/lib/crypto.ts` with a unit test that the same data key opens after rewrapping. Verify: `cd web && npm test`.
- [ ] 2.2 `changePassword` and `deleteAccount` in `web/src/lib/vault.ts` and the API calls.
- [ ] 2.3 An Account screen in `web/src/App.svelte` with the change and delete forms. Verify: all scenario tests of this change pass in `make check`.
