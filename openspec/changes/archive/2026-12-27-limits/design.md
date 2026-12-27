## Decisions

- **Client addresses.** The server never reads or logs a client address. Gunicorn writes no access log unless asked, and the app drops the records of its access logger so that a start option cannot turn it on. `solvent serve` uses a request handler that logs no request lines and shows no address in its messages.
