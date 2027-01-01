## Decisions

- A sign-in began at its expiry minus the lifetime, so no column is added and nothing identifying is stored.
- A sign-in's public id is a hash of its stored token hash, so the list never holds anything that could be presented as a cookie.
- Ending all sign-ins includes the current one, so the browser that asks returns to the sign-in screen.
- A user's request names either one id or all, with the password proof in the same request and checked by the same function as a password change.
