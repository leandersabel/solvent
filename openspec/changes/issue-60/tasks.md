# Tasks

## 1. Tests

- [x] 1.1 Scenario tests for the new and changed scenarios of `vault-access`, written by a test subagent from the delta.

## 2. Server

- [x] 2.1 Refuse an invalid invite with 403 before hashing and hash behind the slots outside the turn in `register`; the scenarios of "Invite checked before hashing" pass.
- [x] 2.2 Limit request bodies per route in `app.py` and set `max_request_body_size` in `cli.py`; the scenarios of "Request bodies are limited" pass.
- [x] 2.3 Cache rate lookups and limit those running at once in `rates.py` and `app.py`; the scenarios of "Rate lookups are limited" pass.
- [x] 2.4 Count the new size of a changed record in `put_record`; the scenarios of "Size limits" pass.
