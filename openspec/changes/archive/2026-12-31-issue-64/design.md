# Design

## Context

This change concerns sign-in limits behind a reverse proxy: how a connection is identified there.

## Goals / Non-Goals

**Goals:** a forwarded header counts only from a trusted proxy; the operator sees a warning otherwise.

**Non-Goals:** changing the limits themselves or adding a way to unlock a username.

## Decisions

- A new setting `TRUSTED_PROXY_ADDRESSES` holds a comma-separated list of addresses and networks. The forwarded header is used only when the peer address is in the list and the number of trusted proxies is above 0. `TRUSTED_PROXY_HOPS` keeps its meaning and defaults to 1 when addresses are set, otherwise 0. Alternative: trust a private-range peer automatically. Rejected, because a private address alone does not make a peer a proxy.
- An invalid entry in the list is ignored, so a typo never trusts everyone.
- The warning is written at most once per minute, so the log is not flooded. It names no address.

## Risks / Trade-offs

- Existing installations with `TRUSTED_PROXY_HOPS` set but no addresses lose forwarded-address handling and log the warning → the README says what to set.
