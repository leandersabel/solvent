## ADDED Requirements

### Requirement: Security events are logged
Solvent SHALL write one entry to its log for each of these events: a successful sign-in, a failed sign-in, a password change, a request refused for a missing right, an invite created, an invite used, an account created, an account removed, a request that changes data without the `X-Solvent-Request` header, and a failed rate lookup. An entry names the kind of event and, where one applies, the username, and no address. It never holds a password, key or token.

#### Scenario: Sign-in succeeds
- **GIVEN** an account named "anna"
- **WHEN** anna signs in with the right password
- **THEN** the log holds one entry that names a successful sign-in and "anna"

#### Scenario: Sign-in fails
- **GIVEN** an account named "anna"
- **WHEN** someone signs in as anna with a wrong password
- **THEN** the log holds one entry that names a failed sign-in and "anna", and no address

#### Scenario: Password changed
- **GIVEN** a signed-in account named "anna"
- **WHEN** anna changes her password
- **THEN** the log holds one entry that names a password change and "anna"

#### Scenario: Right missing
- **GIVEN** a signed-in user who is not an administrator
- **WHEN** they call an administrator's route
- **THEN** the log holds one entry that names a refused request

#### Scenario: Invites and accounts
- **GIVEN** a signed-in administrator
- **WHEN** they create an invite, a person creates an account with it, and the administrator removes that account
- **THEN** the log holds one entry each for the invite created, the invite used, the account created and the account removed, and none contains the invite token

#### Scenario: Request without header
- **WHEN** a request that changes data arrives without the `X-Solvent-Request` header
- **THEN** the log holds one entry that names a request refused for the missing header

#### Scenario: Rate lookup fails
- **GIVEN** a rate source that answers with a certificate error
- **WHEN** a signed-in user asks for rates
- **THEN** the log holds one entry that names a failed rate lookup

### Requirement: Log entries carry their time
Every entry in the log SHALL start with the time it was written, in UTC.

#### Scenario: Time of an entry
- **WHEN** the server writes any entry to its log
- **THEN** the entry starts with a date and time in UTC that is within a minute of the actual time

### Requirement: Names cannot forge log entries
Solvent MUST write every name into the log in escaped form, and MUST refuse a username that holds a control character.

#### Scenario: Line break in a username
- **WHEN** someone enters ten wrong passwords for a username that holds a line break followed by the text "WARNING solvent: sign-in locked for username anna"
- **THEN** every line of the log that holds the text begins with a time and names the whole username in escaped form, and no line names a lock for "anna"

#### Scenario: Control character when creating an account
- **GIVEN** a valid invite
- **WHEN** a person creates an account with a username that holds a control character
- **THEN** Solvent refuses the request and creates no account
