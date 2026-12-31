## Why

Date fields in Solvent follow the browser's language instead of the date format chosen in Settings, so one screen can write 12/31/2026 beside 31.12.2026. Settings also offers only three orders.

## What Changes

- Every date field (adding a holding, updating all holdings, custom range) shows and accepts dates in the chosen format.
- Settings offers five formats, each shown as an example date: 31.12.2026, 31/12/2026, 12/31/2026, 2026-12-31, 31 Dec 2026.
- Existing vaults and backups keep their format.
- Typing is lenient (leading zeros optional, month number allowed with 31 Dec 2026); unreadable input gives a message with the expected format and records nothing.
- Each field still opens a calendar with Monday as first day and no days after today, usable by keyboard and on a phone.

## Impact

- Spec: `net-worth` (Order of dates becomes Format of dates, period custom range).
- Web: date fields, Settings, `display.ts`, `vault.ts`.
