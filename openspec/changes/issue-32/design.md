# Design

## Context

`App.svelte` holds every screen as flags in one component. See proposal.md.

## Decisions

- **Routing:** the address is only a hash with a fixed word per screen (`#/overview`, `#/holdings`, `#/over-time`, `#/settings`, `#/update`, `#/add`, `#/holding`). A single holding is chosen through the history entry's state, never the address, so no address holds anything from the vault. Screens change with `history.pushState`; `popstate` shows the previous screen and never locks. Locking, idle lock and leaving the page behave as before. After signing in the first screen replaces the entry.
- **Shared state:** the period and the open holding live in `App.svelte`; each screen is a component that receives what it needs. Vault state is kept in memory only, as before.
- **Font:** Hanken Grotesk (variable, latin) is bundled by Vite from `@fontsource-variable/hanken-grotesk` so Solvent serves it itself.
- **Look:** CSS variables from the issue; one stylesheet in `app.css`.
- **Phone:** one column; the menu wraps.

## Risks / Trade-offs

Existing scenario tests navigate the single page; their helpers change to open the right screen.
