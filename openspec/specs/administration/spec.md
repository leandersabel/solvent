# administration Specification

## Purpose

Lets an administrator manage who may join Solvent without ever holding or reading a vault.

## Requirements

### Requirement: First administrator
Solvent SHALL let whoever runs the server create the first administrator's invite link on that machine, and in no other way. It MUST refuse to create one once an administrator exists.

#### Scenario: Link on the machine
- **GIVEN** an installation with no administrator
- **WHEN** the operator asks for the first administrator's invite link on the server machine
- **THEN** Solvent prints a link that offers to create an administrator account

#### Scenario: Administrator already exists
- **GIVEN** an installation with an administrator
- **WHEN** the operator asks for the first administrator's invite link on the server machine
- **THEN** Solvent prints no link and says an administrator exists

#### Scenario: No way over the network
- **GIVEN** an installation with no administrator
- **WHEN** someone asks the server over the network to create an administrator's invite
- **THEN** the server refuses and no invite exists

### Requirement: Creating an administrator account
Solvent SHALL create an administrator account from an administrator invite link, a username and a password, and MUST NOT ask for a main currency, a lost password confirmation, an email address or a phone number.

#### Scenario: Administrator created
- **GIVEN** an unused administrator invite link
- **WHEN** the person enters a free username and a strong password and submits
- **THEN** the administration screen is open

#### Scenario: Weak password
- **GIVEN** an unused administrator invite link
- **WHEN** the person enters the password "passwordpassword"
- **THEN** no account is created and Solvent says the password is too easy to guess

#### Scenario: Used link
- **GIVEN** an administrator invite link that already created an account
- **WHEN** a person opens it
- **THEN** Solvent says the link is not valid and offers no way to create an account

### Requirement: Administrators hold no vault
An administrator account MUST have no vault. Solvent SHALL give an administrator no stored vault data and accept none from one.

#### Scenario: Administration screen
- **GIVEN** an administrator
- **WHEN** they sign in
- **THEN** Solvent shows the administration screen, with no holding, net worth or vault

#### Scenario: Records refused
- **GIVEN** a signed-in administrator
- **WHEN** their browser asks for vault records or sends one
- **THEN** the server refuses with the status 403 and stores nothing

### Requirement: Administrators sign in like users
An administrator SHALL sign in with a username and password, under the same limits, locking and answers as a user.

#### Scenario: Wrong password
- **GIVEN** an administrator with the username "boss" and a user with the username "anna"
- **WHEN** someone signs in as "boss" with a wrong password, and as "anna" with a wrong password
- **THEN** both attempts show the same message, and the server's answers have the same status and the same fields

#### Scenario: Locked after leaving
- **GIVEN** an open administration screen
- **WHEN** the user locks it
- **THEN** the sign-in screen appears and the page contains no username of another account

### Requirement: Inviting a user
Solvent SHALL let an administrator create an invite link for a user. The link is shown once, when it is created.

#### Scenario: Invite created
- **GIVEN** a signed-in administrator
- **WHEN** they create an invite
- **THEN** Solvent shows a link, and opening it offers to create a vault

#### Scenario: Not an administrator
- **GIVEN** a signed-in user
- **WHEN** their browser asks to create or list invites
- **THEN** the server refuses with the status 403

### Requirement: Open invites
Solvent SHALL let an administrator see the open invites, each with its expiry, and call one back, after which its link is no longer valid. An invite that is used or has expired is not open.

#### Scenario: List
- **GIVEN** an administrator who created two invites, one of which was used
- **WHEN** they open the invites
- **THEN** Solvent lists one open invite with its expiry

#### Scenario: Call back
- **GIVEN** an administrator and an open invite
- **WHEN** they call it back and a person opens its link
- **THEN** Solvent says the link is not valid and offers no way to create a vault

### Requirement: Invites cannot be read from the server
Solvent MUST NOT store or log an invite token in a readable form, and MUST NOT send it to the server except to use it.

#### Scenario: Link fragment
- **WHEN** an administrator creates an invite and a person opens its link
- **THEN** no request line or log entry of the server contains the token until the person submits it to create the account

#### Scenario: Database
- **GIVEN** an invite created by an administrator
- **WHEN** the server's database files are searched
- **THEN** they do not contain the token
