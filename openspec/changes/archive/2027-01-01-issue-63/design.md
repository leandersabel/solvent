## Decisions

Derived values in `App.svelte` are lazy and keep their last result once nothing reads them. On lock, an effect reads them so they recompute to empty. A new password checker is made for each check.
The last regular expression match of the engine keeps a typed value, so a lock runs one empty match to replace it.
