## Context

`POST /api/invites` makes user invites only; `open_invites` and `revoke` filter on kind `user`. Sessions and records reference accounts with `ON DELETE CASCADE`.

## Decisions

- `POST /api/invites` takes `{"kind": "user" | "admin"}`, default `user`. Listing and call-back cover both kinds, and the list names the kind.
- `GET /api/accounts` lists `id`, `username` and `role` for an administrator. `DELETE /api/accounts/<id>` removes an account in one transaction; the cascade removes its sessions and records. The last-administrator check runs in the same transaction and answers 409 `last_administrator`.
- An administrator who removes their own account is signed out, since the cascade ends the session.
