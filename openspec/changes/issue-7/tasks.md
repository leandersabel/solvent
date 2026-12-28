## 1. Tests

- [x] 1.1 Scenario tests for the delta in `tests/scenarios/`, answering `/api/rates` in the browser

## 2. Server

- [x] 2.1 `rates.py` fetches and merges the sources; `GET /api/rates?date=` relays it; record type `rate`; unit tests with a replaced fetch
- [x] 2.2 `scripts/check-sources.py` and a `make nightly` step that runs it

## 3. Browser

- [ ] 3.1 Units, rate records and exact conversion in `lib/`, with unit tests
- [ ] 3.2 Unit choice and rate fields in the add, update-all and correct forms; units, converted values and rates in the lists, history and totals
