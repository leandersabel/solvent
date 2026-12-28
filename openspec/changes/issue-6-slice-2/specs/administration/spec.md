## ADDED Requirements

### Requirement: Inviting an administrator
Solvent SHALL let an administrator create an invite link for another administrator. The link is shown once, when it is created.

#### Scenario: Administrator invite created
- **GIVEN** a signed-in administrator
- **WHEN** they create an invite for an administrator
- **THEN** Solvent shows a link, and opening it offers to create an administrator account

#### Scenario: Not an administrator
- **GIVEN** a signed-in user
- **WHEN** their browser asks to create an administrator invite
- **THEN** the server refuses with the status 403 and no invite exists

### Requirement: Removing an account
Solvent SHALL let an administrator remove any account after confirming that this destroys its vault. Removing an account MUST delete everything in it at once and end its sessions. This is the administrator's only destructive action.

#### Scenario: Account removed
- **GIVEN** an administrator and a user with a holding
- **WHEN** the administrator removes the user and confirms
- **THEN** the user's name is gone from the accounts and the user can no longer sign in

#### Scenario: Not confirmed
- **GIVEN** an administrator and a user
- **WHEN** the administrator chooses to remove the user and cancels the confirmation
- **THEN** the account remains and the user can still sign in

#### Scenario: Not an administrator
- **GIVEN** a signed-in user and another user
- **WHEN** the first user's browser asks to list accounts or remove the other user
- **THEN** the server refuses with the status 403 and the other user remains

### Requirement: The last administrator stays
Solvent MUST NOT let the last administrator be removed, by themselves or by anyone else.

#### Scenario: Only administrator
- **GIVEN** an installation with one administrator
- **WHEN** they try to remove their own account
- **THEN** Solvent refuses, says the last administrator cannot be removed, and the account remains

#### Scenario: Another administrator exists
- **GIVEN** two administrators
- **WHEN** one removes the other and confirms
- **THEN** the other can no longer sign in and the first still can

## MODIFIED Requirements

### Requirement: Open invites
Solvent SHALL let an administrator see the open invites of both kinds, each with its kind and its expiry, and call one back, after which its link is no longer valid. An invite that is used or has expired is not open.

#### Scenario: List
- **GIVEN** an administrator who created two invites, one of which was used
- **WHEN** they open the invites
- **THEN** Solvent lists one open invite with its expiry

#### Scenario: Call back
- **GIVEN** an administrator and an open invite
- **WHEN** they call it back and a person opens its link
- **THEN** Solvent says the link is not valid and offers no way to create a vault

#### Scenario: Administrator invite listed
- **GIVEN** an administrator who created an invite for an administrator
- **WHEN** they open the invites
- **THEN** Solvent lists the invite as one for an administrator
