## Context

Accounts hold a salt, an auth hash and a wrapped data key. Invites hold a token hash, an expiry and a used time. Records belong to an account.

## Decisions

- `accounts` gains a `role` (`user` or `admin`), `invites` gains a `kind` (`user` or `admin`), an `id` and a creation time. The `id` names an invite in lists and call-backs, because the token is only stored as a hash and the link can be shown once.
- `solvent admin` is a command that opens the database directly. It creates an invite of kind `admin` only when no account has the role `admin`. No route creates one.
- An administrator registers with the same fields as a user, minus `wrapped_key` and records. The browser derives the same keys at sign-in and drops the master key, as an administrator has no data key. Sign-in sends the same fields for both roles; the answer carries the role.
- Invite routes `GET /api/invites`, `POST /api/invites` and `DELETE /api/invites/<id>` need a session of an administrator and answer 403 otherwise. Record routes answer 403 to an administrator.
- The token travels in the link fragment, as for user invites today.
- The existing command `solvent invite` stays; it creates user invites on the machine.
