# Tasks

## 1. Server

- [x] 1.1 Add `role` to accounts and `kind`, `id` and creation time to invites, with an upgrade for an existing database; verify with a unit test that an old database opens and its accounts are users.
- [x] 1.2 Add `solvent admin` and administrator registration without a vault; verify with unit tests for the first-administrator rule and a registered administrator.
- [x] 1.3 Refuse record routes to an administrator, and add the invite routes for administrators; verify with unit tests for 403 to users and administrators and for list and call-back.

## 2. Browser

- [ ] 2.1 Create an administrator from an administrator invite link, sign in as one, and show the administration screen with create, list and call back of invites; verify with the scenario tests of this change.

## 3. Documentation

- [ ] 3.1 Describe `solvent admin` and the administration screen in README.md; verify the commands run as written.
