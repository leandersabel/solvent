# Tasks

## 1. Scenario tests

- [ ] 1.1 A test subagent writes the scenario tests for the delta, committed failing; verify `make check` compares names cleanly

## 2. Server

- [ ] 2.1 Add `DELETE /api/records/<id>` for the signed-in account with a server test; verify the test passes

## 3. Vault model

- [ ] 3.1 Keep all values per holding; add functions to record values, correct, remove, rename, archive, delete; verify unit tests and existing scenarios pass

## 4. Screens

- [ ] 4.1 Update-all form with last values and dates; verify its scenarios pass
- [ ] 4.2 Holding history with correct, remove, rename, archive and delete with confirmation, and the archived list; verify their scenarios pass
- [ ] 4.3 Run `make check` and fix leftovers
