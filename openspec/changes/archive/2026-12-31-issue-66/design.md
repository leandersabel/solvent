# Design

## Decisions

- Each account has a restore counter, starting at 0, that raises by one whenever all records are replaced. Each session stores the counter value it last saw.
- A session sees the current counter when it lists the records, when it is created (sign-in and registration) and when it replaces the records itself. A write, delete or replace from a session whose value differs from the account's counter is refused with 409 "stale".
- Version numbers cannot decide this: a restore resets them, and an outdated device may add records the restore removed. Existing databases get the new columns with value 0 through `upgrade`, so no outdated session is created by the upgrade.
- The 409 is the same refusal an outdated record gets. Changes to the app are out of scope: the user signs in again to load the restored vault.
- Another tab that shares the cookie of the restoring tab is not covered.
