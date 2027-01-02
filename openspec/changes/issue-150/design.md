# Design

## Decisions

- Undoing deletes the `archived` date from the stored holding and bumps its version, like archiving sets it. No values change, so the history and the net worth computations need nothing new: they already ignore holdings without an archive date.
- Archive and Undo archive are one button slot in the holding header, chosen by whether the holding has an archive date.
