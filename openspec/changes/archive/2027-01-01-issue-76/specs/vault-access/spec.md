## ADDED Requirements

### Requirement: Usernames are checked
Solvent MUST accept a username only when it holds 1 to 64 characters after spaces at its start and end are removed and none of them is a control character. Solvent SHALL treat usernames that differ only in capital letters as the same.

#### Scenario: Longest username
- **GIVEN** a valid invite
- **WHEN** a person creates an account with a username of 64 characters
- **THEN** the account is created

#### Scenario: Username too long
- **GIVEN** a valid invite
- **WHEN** a person creates an account with a username of 65 characters
- **THEN** the server refuses it with the status 400 and creates no account

#### Scenario: Empty username
- **GIVEN** a valid invite
- **WHEN** a person creates an account with a username of only spaces
- **THEN** the server refuses it with the status 400 and creates no account

#### Scenario: Capital letters
- **GIVEN** an account named "anna"
- **WHEN** a person creates an account with the username "Anna" and another valid invite
- **THEN** the server refuses it with the status 409

### Requirement: Password checks are limited for the whole server
Solvent MUST run at most 4 password checks at the same time, whoever asks. A check that finds no free place within 10 seconds MUST be answered with the status 503. Requests that need no password check MUST NOT wait for one.

#### Scenario: Many sign-ins at once
- **GIVEN** a server and a signed-in user
- **WHEN** 40 sign-ins for unknown usernames arrive at once and the user asks for the vault's records meanwhile
- **THEN** every sign-in is answered with the status 401, 429 or 503 and the records arrive within 500 milliseconds

### Requirement: An account holds a limited number of sign-ins
Solvent MUST let one account hold at most 10 sign-ins at the same time. A new sign-in beyond that MUST end the sign-in that was unused for the longest time, and the ended token MUST be refused.

#### Scenario: Ten sign-ins
- **GIVEN** an account
- **WHEN** it signs in 10 times, each in another browser
- **THEN** all 10 sign-ins are answered when they request the vault's records

#### Scenario: An eleventh sign-in
- **GIVEN** an account signed in 10 times, each in another browser
- **WHEN** it signs in an eleventh time in another browser
- **THEN** the sign-in unused for the longest time is refused with the status 401 and the other 10 are answered
