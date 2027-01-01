## Why

Recording values is the main use of Solvent, and on a computer it should fit on one screen. With the menu at the side and the compact sizes in place, the recording screen, Over time, Settings and adding a holding still have their old arrangement (requirement 25 of `product.md`).

## What Changes

- Recording shows the list of recordings left of the form, the title, date and rates on one line above the form, one line per holding, and a result bar at the bottom with the net worth, its change, "Cancel" and "Save".
- Over time is arranged like Overview.
- Settings stands in one panel with a section per topic; dimensions and categories form one table.
- Adding a holding uses one panel with related fields on one line.
- Signing in and creating a vault take the new sizes; the administration lists people and invites as tables.
- On a phone the parts stack and the result bar stays at the bottom.
- "Save values" is now called "Save".

## Capabilities

### Modified Capabilities

- `screens`: arrangement of recording, Over time, Settings, adding a holding, administration and the phone.
- `holdings`: where the resulting net worth, "Save", "Cancel", "Change date" and "Delete recording" stand.

## Impact

`web/src/App.svelte` and its styles; scenario tests for screens, holdings, dimensions and administration.
