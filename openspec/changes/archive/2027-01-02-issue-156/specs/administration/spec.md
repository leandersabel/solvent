## MODIFIED Requirements

### Requirement: Removing an account
Solvent SHALL let an administrator remove any account after confirming that this destroys its vault. Removing an account MUST delete everything in it at once and end its sessions. "Remove" SHALL be set apart from "End all sign-ins". This is the administrator's only destructive action.

#### Scenario: Account removed
- **GIVEN** an administrator and a user with a holding
- **WHEN** the administrator removes the user and confirms
- **THEN** the user's name is gone from the accounts and the user can no longer sign in

#### Scenario: Not confirmed
- **GIVEN** an administrator and a user
- **WHEN** the administrator chooses to remove the user and cancels the confirmation
- **THEN** the account remains and the user can still sign in

#### Scenario: Remove apart from End all sign-ins
- **GIVEN** an administrator and a user
- **WHEN** the administrator opens the accounts
- **THEN** in the row of the user "Remove" is at least 24 pixels away from "End all sign-ins"

#### Scenario: Not an administrator
- **GIVEN** a signed-in user and another user
- **WHEN** the first user's browser asks to list accounts or remove the other user
- **THEN** the server refuses with the status 403 and the other user remains
