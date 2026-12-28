## Decisions

- **Points:** the chart has a point at the start and the end of the period and at every date within it on which a value was recorded or a holding archived. Each point is the net worth on that date, rounded as shown.
- **Parts:** with a dimension chosen, one line per category plus one for holdings not filed, each counting the holdings of that part with the net worth rules; a part with no holding is left out. Without a dimension there is one line. Lines are not stacked, so debts need no special treatment. The choice is not stored.
- **Labels:** every line is named in a legend beside it, not by colour alone; lines also differ in dash pattern.
- **Colours:** the petrol tints `#2b6b7a`, `#4f95a3`, `#84c0ca`, `#c9ebef`, repeated by part with a different dash pattern.
- **Keyboard:** the chart is one focusable element; left and right arrow keys move over the points and a text readout names the date and the figure of each part.
- **Table:** a table with a row per point and a column per part sits under the chart in a closed disclosure, and is always in the page.
