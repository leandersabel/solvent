## Decisions

- The native `input[type=date]` follows the browser language and cannot be formatted, so it is replaced by a Svelte component: a text input that parses and formats with the chosen format, plus a calendar popup (Monday first, `max` today, keyboard navigable, touch sized).
- Stored format ids keep `ymd`, `dmy` (31.12.2026) and `mdy`, so vaults and backups need no migration. Two ids are added: `dmy-slash` (31/12/2026) and `dmon` (31 Dec 2026).
- Parsing and formatting live in `display.ts` with unit tests. The component value is always ISO `YYYY-MM-DD`; only display and typing use the format.
