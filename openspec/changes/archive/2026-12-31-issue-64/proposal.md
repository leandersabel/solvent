# Proposal

## Why

Issue 64 covers the area of sign-in limits behind a reverse proxy, and what the operator is told about it.

## What Changes

- Solvent reads `X-Forwarded-For` only from a connection whose address the operator named as a trusted proxy.
- Solvent logs a warning when a forwarded header arrives from a connection that is not a trusted proxy.
- The README and the TrueNAS file tell the operator that only the proxy should reach the port, what the settings mean, and what the sign-in limits do.

## Capabilities

### New Capabilities

### Modified Capabilities
- `vault-access`: "Connections are told apart without a readable address" trusts a forwarded header only from a named proxy; a new requirement logs an untrusted forwarded header.

## Impact

`server/solvent/limits.py`, `server/solvent/app.py`, `README.md`, `truenas/app.yaml`, and the scenario tests for sign-in limits.
