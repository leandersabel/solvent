## Why

Solvent has to be easy to run at home and safe without extra settings (issue 11). `product.md` asks that it installs with Docker or entirely through the TrueNAS screens, with as few settings as possible.

## What Changes

- Add the capability `installation`: the one required setting and the message for a missing one, installing with Docker, installing and creating the first administrator through the TrueNAS screens, and an image that protects itself without any container option.
- Ship a ready-made TrueNAS app definition that asks for the secret only.
- Harden the image: a numeric user that is not root, no setuid files, everything root-owned and read-only except `/data`, and one server process with threads.

## Impact

- `Dockerfile`, `server/solvent/cli.py`, `server/pyproject.toml`, the new `truenas/app.yaml`, `README.md`.
