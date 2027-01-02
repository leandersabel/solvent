## Decisions

- The check is in the browser only, before anything is derived or sent. Labels "Repeat password" and "Repeat new password" are exact; the existing "Password" and "New password" labels stay.
- The repeat fields use `autocomplete="new-password"` so a password manager fills both.
- The repeat value is cleared wherever the new password is cleared (success, lock, leaving the form), so the memory rule of a locked vault holds.
- A mismatch is reported before the strength check, and only that message shows.
- Scenario tests match the new fields with exact labels, because "Password" is a substring of the other labels.
