## Decisions

- **Settings.** `kdf = {v, m, t, p}`: version, memory in KiB, passes, parallelism. `v` 2 means the password is normalized with NFKC before use. The account without `kdf` is an earlier one: `v` 1, 64 MiB, 3, 1, password used as typed. The server keeps `kdf` as JSON, checks bounds (`m` 65536..1048576, `t` 3..16, `p` 1..4, `v` 2) on every write and returns it with the salt. An unknown username gets the settings of a new vault, so the answer looks the same.
- **Browser check.** The browser refuses `m`, `t` or `p` below the current constants, and above the bounds, for accounts and backup files alike.
- **Earlier accounts.** The browser tries the password as typed, then its NFKC, NFC and NFD forms (duplicates dropped), until the server accepts one.
- **Ways to sign in.** `logins` is a JSON list of `{id, type: "password", public_key, private_key, vault_key}`. The key pair is ECDH P-256. `private_key` is the PKCS8 key wrapped by the master key of that way. `vault_key` is the data key encrypted for `public_key` (ephemeral ECDH, HKDF-SHA-256, AES-GCM). Opening a vault: master key, private key, vault key. The password change wraps the private key again and leaves the rest.
- **Conversion.** After an earlier account signs in, the browser derives keys for the normalized password with current settings and a new salt, builds `logins` from the data key and sends it to `POST /api/account/convert`, proving the old password like a password change. Other sign-ins stay. The old `wrapped_key` is emptied. A failed conversion is ignored and retried at the next sign-in.
- **Backup.** Format 2 holds `salt`, `kdf` and `logins`. Format 1 files hold `salt` and `wrapped_key` and restore with the earlier settings.
- **Administrators** have no vault: registration stores `kdf` only.
