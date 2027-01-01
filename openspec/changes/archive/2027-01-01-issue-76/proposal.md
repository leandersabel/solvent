## Why

`product.md` requires OWASP ASVS 5.0.0 level 2. Its items 2.1.1, 2.1.3 and 7.1.2 ask for written rules for each input, limits for the whole server and a limit on the sign-ins of one account, and the README lacks the operator and data documentation that items 3.5.4, 6.1.1, 11.1.1, 11.1.2, 12.1.1, 12.2.2, 13.1.1, 14.1.1, 14.1.2, 15.1.1 and 16.1.1 ask for.

## What Changes

- The rules for a username are written down and tested.
- The limit on password checks for the whole server is written down and tested.
- An account holds at most 10 sign-ins; a new one ends the one unused longest.
- The README documents serving over HTTPS, misuse of the sign-in limits, the hosts of the rate lookup, the log, updates, the data held and the keys and algorithms.

## Impact

`server/solvent/app.py`, `README.md`; the vault-access spec.
