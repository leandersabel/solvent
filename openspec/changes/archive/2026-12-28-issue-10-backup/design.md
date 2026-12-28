## Decisions

- **File:** one JSON file `solvent-backup-<date>.json` with the format version, the account id, the salt and the wrapped data key as stored on the server, and every record as stored (still encrypted). It is locked by the password because the data key inside is wrapped by a key derived from that password. It holds no readable content.
- **Restore:** the browser derives the file's keys from the password the user enters for the file, opens every record with the file's data key, and seals them again under the signed-in vault's data key and account id, at version 1. The password, salt and wrapped key of the signed-in account stay as they are, so a file never changes or gives a way into an account.
- **Atomic:** the browser first opens and seals everything, then sends all records in one `PUT /api/records`. The server validates all and replaces the account's records in one transaction. Any failure leaves the vault as it was.
- **Versions:** the file format has a version, and each record keeps its schema version, which is used when opening it. A file whose format or record schema is newer than the running version is refused before anything is sent.
