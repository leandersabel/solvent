## Decisions

- **Frame:** A CSS grid on the page: a 208 pixel column (`position: sticky`, full height) and the content. Below 900 pixels wide the menu column becomes a bar on top, as today.
- **Pointer sizes:** Sizes follow `@media (pointer: coarse)`, not the width, so a narrow desktop window stays compact.
- **Tables:** Holdings and the history use real `<table>` elements. The name of a holding is a link-styled `button` inside a row whose click opens it. Rows keep the `data-testid`s `holding`, `value`, `age`, `holding-value` and `holding-unit-value`.
- **Row actions:** Correct and Remove are always in the DOM and shown with `:hover` and `:focus-within` on a fine pointer, always on a coarse one.
- **Overview height:** The Overview page is a flex column of the viewport height; the chart takes what is left with a minimum height, so nothing scrolls at 1280 by 900.
- **Unchanged:** Colors and typeface stay. Other screens keep their arrangement and only take the new sizes.
