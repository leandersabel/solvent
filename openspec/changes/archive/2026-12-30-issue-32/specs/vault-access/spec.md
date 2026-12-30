# Spec Delta

## MODIFIED Requirements

### Requirement: Changing the password
Solvent SHALL let a signed-in user change their password after entering the current one. The new password MUST meet the password strength rule. The vault's contents MUST stay readable with the new password and MUST NOT be readable with the old one. Every other sign-in of the account MUST end, and the current one goes on. Wrong current passwords count toward the same sign-in limits as wrong passwords at sign-in. Neither password MUST leave the browser.

#### Scenario: Password changed
- **GIVEN** an open vault with the holding "Zurich savings"
- **WHEN** the user opens Settings, enters the current password and a new strong password in "Current password" and "New password", and chooses "Change password"
- **THEN** Solvent says the password was changed, the vault stays open, and after locking, the new password opens the vault with "Zurich savings" and the old one does not

#### Scenario: Wrong current password
- **GIVEN** an open vault
- **WHEN** the user enters a wrong current password and a new strong password and chooses "Change password"
- **THEN** Solvent says the current password is wrong and the old password still opens the vault

#### Scenario: Weak new password
- **GIVEN** an open vault
- **WHEN** the user enters the right current password and the new password "passwordpassword"
- **THEN** Solvent says the password is too easy to guess, changes nothing and the old password still opens the vault

#### Scenario: Other sign-ins end
- **GIVEN** a user signed in in two browsers
- **WHEN** one of them changes the password
- **THEN** the other browser's request for the vault's records is refused with the status 401, and the first browser's is answered

#### Scenario: Wrong current passwords are limited
- **GIVEN** a signed-in user
- **WHEN** their browser sends 10 password changes with a wrong current password and then one with the right one
- **THEN** the last one is refused with the status 429 and the password is unchanged

#### Scenario: Passwords stay in the browser
- **GIVEN** an open vault
- **WHEN** the user changes the password
- **THEN** no request the browser sends contains the old or the new password

### Requirement: Deleting the account
Solvent SHALL let a signed-in user delete their account after entering their password and confirming. Deleting MUST remove everything in the account at once, end all its sign-ins and keep nothing in reserve.

#### Scenario: Account deleted
- **GIVEN** an open vault with a holding
- **WHEN** the user opens Settings, chooses "Delete account", enters the password in "Password", and chooses "Confirm delete account"
- **THEN** the sign-in screen appears, the user can no longer sign in, and the server's database holds no account, record or sign-in of that user

#### Scenario: Not confirmed
- **GIVEN** an open vault
- **WHEN** the user chooses "Delete account" and then "Cancel"
- **THEN** the account remains and the vault stays open

#### Scenario: Wrong password
- **GIVEN** an open vault with a holding
- **WHEN** the user enters a wrong password and chooses "Confirm delete account"
- **THEN** Solvent says the password is wrong and the account and its holding remain

#### Scenario: Other sign-ins end
- **GIVEN** a user signed in in two browsers
- **WHEN** one of them deletes the account
- **THEN** the other browser's request for the vault's records is refused with the status 401

#### Scenario: Wrong passwords are limited
- **GIVEN** a signed-in user
- **WHEN** their browser asks to delete the account with a wrong password 10 times and then with the right one
- **THEN** the last one is refused with the status 429 and the account remains
