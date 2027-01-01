## Context

`web/src/App.svelte` holds every screen and its styles. The side menu, the compact sizes and the `.t` table style exist already. The recording screen is a three-column grid (list, form, aside); Over time, Settings and adding a holding are stacks of cards.

## Decisions

- **Result bar.** The net worth, change, "Cancel" and "Save" move out of the aside into a bar that is `position: sticky; bottom: 0` at the end of the content column. It is a flex row with wrapping; the net worth block uses `white-space: nowrap`. The same bar serves the phone. "Save values" becomes "Save", and the button keeps `form="rec-form"`.
- **Recording layout.** A two-column flex layout: the list of recordings (`flex: 1.2 1 264px`), and the column with the title line, the form and the rates. The rates move into the title line as a wrapping flex group. "Change date" and "Delete recording" go beside the title. The date field keeps its place in that line.
- **Form rows.** The two-column upd table becomes the shared `.t` table with the columns Holding, Last recorded, Value with unit, "Unchanged" and Change. The change per holding is the holding's entry converted at the rate in use minus its value before, using the helpers that already compute the resulting net worth. Rows without a valid entry show no change.
- **Over time.** Reuse the structure of Overview: one line with the figures, one line with the choices, and a flex-growing chart. The chart component already exposes the choices of chart and split, so they are lifted to the second line only if the component allows it; otherwise the component's own control row is that line.
- **Settings.** One `.card` with sections laid out as a name column and a fields column. Dimensions and categories share one table; forms for a new name appear only once asked for through local state.
- **Adding a holding.** A card with `max-width` fitted to content and a two-column grid for unit/value and date/rate.
- **Before the vault is open.** The administration lists use `.t` tables.
- **Phone.** Below 900 pixels everything stacks as today; the result bar stays sticky at the bottom.

## Risks

- Scenario tests locate buttons by name. Rows of the dimension table use `aria-label` such as "Rename Cash" only if the test subagent's tests need unique names; the visible text stays "Rename" and "Delete".
