# Design

## Context

The browser derives a master key and an auth key from the password with Argon2id and a per-account salt. The server stores a hash of the auth key, the salt and the data key wrapped by the master key. Records are encrypted with the data key and never change when the password changes.

## Decisions

- **Same data key.** A password change picks a new salt, derives new keys, and wraps the same data key under the new master key. No record is rewritten. Any flow that changes the data key must rewrite every wrapper in one transaction; this one does not change it.
- **Proof of the current password.** Both routes carry the auth key derived from the current password and check it behind the same verification slots, retry hint and username limits as sign-in. A wrong one is refused with 403 `wrong_password`, so the browser does not read it as an ended session.
- **Own account data.** `GET /api/account` returns the signed-in user's salt and wrapped key, so the browser can derive the old keys without keeping a password or wrapped key in the open vault.
- **One transaction.** The route replaces salt, auth hash and wrapped key and deletes every other session in one transaction, so no state exists where the old password opens the new wrapper.
- **Deleting.** `DELETE /api/account` removes the account row. Foreign keys cascade to records and sessions. The database runs with secure delete.
- **Users only.** Both routes refuse an administrator, who has no vault; an administrator is removed by another administrator.
