## Why

Every screen is built like a phone screen. The computer is the main device, so the screens should use its space and precision: a menu at the left edge, the full width, compact controls, and tables for Holdings and a single holding.

## What Changes

- The menu becomes a column at the left edge on a computer and stays on top in a narrow window.
- Content fills the width beside the menu, up to 1600 pixels.
- Buttons, fields and rows are compact on a computer and at least 44 pixels high on a touch screen.
- Overview, Holdings and a single holding are rearranged as in the approved mockups. Holdings and the history of a holding become tables.
- The type scale, card corners and button shapes change.
- Screens not listed here (Over time, Settings, Recording, Adding a holding) get the new frame and sizes and keep their arrangement for the follow-up issue.

## Capabilities

### Modified Capabilities

- `screens`: menu, Overview, Holdings screen, one calm look, shapes; new computer frame and touch sizes.
- `holdings`: holdings as tables, value in the main currency, a single holding as a table.

## Impact

`web/src/App.svelte` (markup and styles), the scenario tests for screens and holdings.
