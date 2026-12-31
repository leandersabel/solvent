## Decisions

- Registration checks the invite first (read only), then hashes behind the same slots as sign-in with the turn given back, then takes the turn again and uses the invite. A request that finds no slot answers 503 as sign-in does.
- Body limits are set per request in `before_request` through `request.max_content_length`: 16 KiB by default, 128 KiB for `PUT /api/records/<id>`, 1 MiB for `POST /api/register` (up to 10 records of 64 KiB), and 48 MiB for `PUT /api/records` of a signed-in account (32 MiB of record data plus the fields around it). waitress gets `max_request_body_size` of 48 MiB, so it never spools more.
- Rates are cached per date for one hour when found and for one minute when the lookup failed, at most 256 dates. Two lookups run at once at most (the server has 4 threads); a lookup that finds no free place answers 503 at once, which the browser treats as a failed lookup.
- A changed record counts its new size minus its old size, and only growth beyond 32 MiB is refused.
