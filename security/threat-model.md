# Threat model

## Defended

| Adversary | Defense |
|---|---|
| Network attacker, passive or active | TLS everywhere with HSTS, against interception of the sign-in and tampering with the served crypto JavaScript |
| Host operator with shell access | Zero-knowledge encryption against passive observation (logs, debugger, database dump). AAD binding against tampering with ciphertext (relocating, swapping, replaying a blob) |
| Compromised server process | Same boundary as the host operator |
| Administrator of the same instance | Structural. An administrator has no key wrapper and no records, so its session holds no key material. Removing an account destroys its vault and never opens it. Every new admin task is checked against this boundary |
| Another vault owner of the same instance | Per-account salts and keys, so no vault opens with another account's password |
| Compromised dependency or CDN | Browser JavaScript and WASM are self-hosted and pinned |

## Not defended

- A host operator who actively modifies the served JavaScript to capture a password at sign-in. Closing this needs independent code verification and is out of scope. Holding the machine and holding an administrator login are different powers, and only the first can do this.
- An offline attacker with a database dump or an export file. Protection is password strength times the Argon2id cost, and no rate limit applies offline.

## Accepted leaks

- Sign-in timestamps, per-user record counts (including roughly how many priced symbols a vault holds, visible in the size of a recording's burst of writes), request sizes, and when an unlocked page comes back into view.
- Whatever a TLS-terminating intermediary (reverse proxy, CDN edge, tunnel) sees of connection metadata.
- Someone holding both the server secret and the database can recover the address behind an address key that is still stored, by hashing every candidate address.
- The rate proxy learns the user's main currency and the date of each lookup.
- Wholesale deletion of a vault's records. Detecting it needs a key-authenticated manifest of expected record ids and versions, which Solvent does not ship.
