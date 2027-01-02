## Why

Actions that destroy something stand beside everyday ones: "Delete" beside "Record values" on a holding, "Remove" beside "Correct" in its history, "Delete" beside "Rename" in Settings. Removing a value and deleting a category also happen on one click. A slip costs data that only a backup brings back.

## What Changes

- In the history of a holding a row offers only "Correct". While correcting, the row offers "Save correction" and "Cancel", with "Remove" set apart.
- "Delete" of a holding moves below the history. "Delete recording" moves to the end of the form. "Archive" stays.
- In Settings a row of a dimension or category offers "Edit" instead of "Rename" and "Delete". Editing shows the name with "Save" and "Cancel", and "Delete" set apart.
- "Remove" on an account is set apart from "End all sign-ins".
- Every destructive action asks first, naming what will be lost. The button that confirms never appears where the first one was.

## Impact

`openspec/specs/holdings/spec.md`, `screens`, `dimensions`, `administration`, `web/src/App.svelte` and the scenario tests.
