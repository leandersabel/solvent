## Decisions

- The holdings affected are those, archived ones included, other than the one being edited, in the same unit and with a value on the date of the rate, because `inMain` converts a value with the rate of the value's own date.
- The line appears while the typed rate differs from the recorded rate of that unit and date, and it needs no data beyond the decrypted vault. Its logic is a pure function in `web/src/lib/vault.ts`.
