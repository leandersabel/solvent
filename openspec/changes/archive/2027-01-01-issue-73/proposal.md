## Why

`product.md` requires OWASP ASVS 5.0.0 level 2, which asks for no redirects and a fixed list of hosts. The rate lookup follows redirects, accepts a date with a trailing line break (answer 500), and ends in an uncaught exception for a number such as `1e80000000`.

## What Changes

- A rate source that answers with a redirect counts as a failed source.
- A date with a trailing line break is refused with 400.
- A number a source gives that cannot be used counts as a failed source, and the other source still answers.

## Impact

`server/solvent/rates.py`, `app.py`; the vault-access spec.
