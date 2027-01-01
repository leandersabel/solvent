## MODIFIED Requirements

### Requirement: Opening a vault
Solvent SHALL open a vault with its username and password, however the device writes the characters of the password.

#### Scenario: Correct password
- **GIVEN** a locked vault that holds a holding
- **WHEN** the user signs in with the right username and password
- **THEN** the vault is open and shows that holding

#### Scenario: Wrong password and unknown username
- **GIVEN** an account with the username "anna"
- **WHEN** someone signs in as "anna" with a wrong password, and then with a username that does not exist
- **THEN** both attempts show the same message, and the server's answers have the same status and the same fields

#### Scenario: Umlaut written in another form
- **GIVEN** a vault created with a password whose "ü" is written as "u" and a separate mark
- **WHEN** the user signs in with the same password whose "ü" is one character
- **THEN** the vault is open

## ADDED Requirements

### Requirement: Recorded password protection
Solvent SHALL record with each account the settings of the password protection its key was made with, and MUST refuse to sign in when the recorded settings are weaker than those of a new vault.

#### Scenario: Settings recorded
- **WHEN** a person creates a vault
- **THEN** the account holds the settings of its password protection

#### Scenario: Weaker settings
- **GIVEN** an account whose answer to the sign-in lookup names weaker settings than a new vault uses
- **WHEN** the user signs in with the right password
- **THEN** Solvent refuses to sign in, says the account's protection is too weak and opens nothing

#### Scenario: New password uses current settings
- **GIVEN** an open vault
- **WHEN** the user changes the password
- **THEN** the account holds the settings of a new vault and the user signs in with the new password

### Requirement: Ways to sign in
Solvent SHALL let an account hold a list of ways to sign in, each with a key pair of its own and the key of the vault stored for it. The password SHALL be the only way for now, and the user MUST NOT notice the list.

#### Scenario: One way for a new vault
- **WHEN** a person creates a vault
- **THEN** the account holds exactly one way to sign in, a password, with a public key and the vault key stored for it, and the vault opens with the password

#### Scenario: Changed password keeps the vault
- **GIVEN** an open vault with a holding
- **WHEN** the user changes the password and signs in again with the new one
- **THEN** the vault shows that holding and the account still holds one way to sign in with the same public key

### Requirement: Existing vaults are converted
Solvent SHALL convert a vault made by an earlier version once, when the user next opens it, without losing anything.

#### Scenario: Earlier vault
- **GIVEN** an account made by an earlier version, with a holding
- **WHEN** the user signs in with the right password
- **THEN** the vault shows that holding, the account now holds its protection settings and one way to sign in, and the next sign-in opens the vault as well

#### Scenario: Earlier vault with a password written with separate marks
- **GIVEN** an account made by an earlier version with a password whose "ü" is written as "u" and a separate mark
- **WHEN** the user signs in with that password
- **THEN** Solvent shows the same message as for a wrong password and opens nothing
