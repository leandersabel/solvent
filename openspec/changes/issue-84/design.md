## Context

The server stores encrypted records per account. The browser holds the data key. Today nothing tells the browser that the server dropped, added or swapped a record.

## Decisions

- The list is one more encrypted blob per account, sealed with the data key and bound to the account (`type` "manifest", fixed id). It holds `{id, type, version}` for every record. The server keeps it in `accounts.manifest` with a counter `manifest_seq`. The seal does not include the counter, so a restore can replace the list without knowing it.
- Record saves and deletes carry `manifest: {data, base}`. In one transaction the server checks `base == manifest_seq`, applies the change, stores the list and raises the counter. On a mismatch it answers 409 `manifest_conflict` and stores nothing. The browser then reads the list (`GET /api/manifest`), applies its change to it, and tries again. Only its own change is applied, so a parallel change of another device is kept.
- A request without `manifest` still works and leaves the list as it is. The browser always sends one. Tampering through the API therefore shows up as a difference.
- `PUT /api/records` (restore) and register take `manifest` too and store it with the records. The restore raises the counter.
- Existing vaults: `GET /api/records` returns the list or null. When null, the browser seeds it through `PUT /api/manifest` with `base` 0, accepted only while the server holds none. A conflict there means another device seeded first, and the browser compares against that list instead. The first opening shows no notice.
- The list body can be as large as 50,000 entries, so record and manifest routes of a signed-in account take up to 8 MiB. The list is limited to 6 MiB.
- The backup already carries the same list. It stays.
- Notice text is shown beside the damaged notice, on every screen.

## Risks

- Every save sends the whole list. Accepted: vaults hold hundreds of records.
- A browser that sends no list leaves a difference that shows as an attack. Browser and server ship together.
