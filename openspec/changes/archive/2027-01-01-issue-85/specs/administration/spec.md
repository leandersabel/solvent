# Spec Delta

## ADDED Requirements

### Requirement: Ending all sign-ins of an account
Solvent SHALL let an administrator end all sign-ins of any account after confirming, without removing or changing anything else in it. The administrator MUST NOT be shown how many sign-ins the account has. The person whose sign-ins ended signs in again with the same password and finds the vault unchanged.

#### Scenario: Sign-ins ended
- **GIVEN** an administrator and a user with a holding, signed in in two browsers
- **WHEN** the administrator chooses "End all sign-ins" at the user and confirms
- **THEN** both browsers' requests for the vault's records are refused with the status 401, and the user signs in again and finds the holding

#### Scenario: Not confirmed
- **GIVEN** an administrator and a signed-in user
- **WHEN** the administrator chooses "End all sign-ins" at the user and cancels the confirmation
- **THEN** the user's request for the vault's records is still answered

#### Scenario: No count
- **GIVEN** an administrator and a user signed in in two browsers
- **WHEN** the administrator opens the accounts
- **THEN** neither the screen nor the server's answer says how many sign-ins the user has

#### Scenario: Not an administrator
- **GIVEN** a signed-in user and another signed-in user
- **WHEN** the first user's browser asks to end all sign-ins of the other
- **THEN** the server refuses with the status 403 and the other user's sign-in is still answered

### Requirement: Ending sign-ins is logged
Solvent SHALL write one entry to its log each time sign-ins are ended, by the user or by an administrator. An entry names the kind of event and the username of the account, and no address, and never holds a password, key or token.

#### Scenario: User ends sign-ins
- **GIVEN** a signed-in user
- **WHEN** they end all their sign-ins
- **THEN** the log holds an entry for it that names their username

#### Scenario: Administrator ends sign-ins
- **GIVEN** an administrator and a user
- **WHEN** the administrator ends all sign-ins of the user
- **THEN** the log holds an entry for it that names the user's username
