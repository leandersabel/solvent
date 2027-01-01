## 1. Tests

- [ ] 1.1 A test subagent brings the scenario tests in line with the delta specs

## 2. Server

- [ ] 2.1 Store the list with the account, return it with the records, and add `GET`/`PUT /api/manifest`
- [ ] 2.2 Store list and change together on record save, record delete, restore and register, with the conflict check and the larger body limit

## 3. Browser

- [ ] 3.1 Keep the list in the vault, send it with every change, rebase on a conflict, and seed it for a vault without one
- [ ] 3.2 Compare the list with the records on opening, and show the notice on every screen
- [ ] 3.3 Send a matching list with a restore

## 4. Documentation

- [ ] 4.1 README: a complete earlier state goes unnoticed; correct the comment on `openRecord`
