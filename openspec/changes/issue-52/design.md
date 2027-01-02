## Decisions

- Frankfurter's v2 `rates` interface supplies the four metals, per 1 EUR, each with the day of its figure. `cdn.jsdelivr.net` is no longer contacted.
- The server answers 502 only when no source answered. When a source answered but knew no rate for the date, it answers with an empty table, so the browser can tell "no market rate exists" from "lookup failed".
- Rates already recorded are never rewritten.
