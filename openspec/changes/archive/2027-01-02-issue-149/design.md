## Decisions

- The server stores a record whatever its version. The version stays because the record is encrypted with it.
- Before a change and after it, the browser reads the records again. A change starts from what the server holds, so a value for a date that another device recorded is replaced, not added next to it. The browser then shows what the server holds.
