# Proposal

## Why

Everything in Solvent sits on one long page. The main screen should show where the user stands, with everything else one step away, in one calm look (product.md, Screens and Interaction capability).

## What Changes

- A menu with Overview, Holdings, Over time and Settings, shown with the name Solvent and Lock on every screen of an open vault.
- What exists today moves into those screens, plus screens of their own for updating all holdings, adding a holding and a single holding.
- The period is shared between Overview and Over time; the browser's back button moves between screens without locking.
- One calm light look on every screen, including sign-in, vault creation and administration, with Hanken Grotesk served by Solvent.
- The split by a dimension and the table of the chart move to Over time; Overview shows the chart without a split.

## Capabilities

### New Capabilities
- `screens`: the menu, what each screen holds, navigation and the look.

### Modified Capabilities
- `net-worth`: period on Over time too, split and table on Over time.
- `backups`: backup is made in Settings.
- `vault-access`: password and account deletion are in Settings.

## Impact

`web/` only: routing, a screen per component, styles and the font. The server serves the font as a static file.
