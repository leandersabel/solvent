## ADDED Requirements

### Requirement: Administrators change their password
Solvent SHALL let a signed-in administrator change their password on the administration screen after entering the current one. The new password MUST meet the password strength rule. The new password MUST open the administrator's sign-in and the old one MUST NOT. Every other sign-in of the account MUST end, and the current one goes on. Wrong current passwords count toward the same sign-in limits as wrong passwords at sign-in. Neither password MUST leave the browser.

#### Scenario: Password changed
- **GIVEN** an open administration screen
- **WHEN** the administrator enters the current password and a new strong password in "Current password" and "New password", and chooses "Change password"
- **THEN** Solvent says the password was changed, the screen stays open, and after locking, the new password signs in and the old one does not

#### Scenario: Wrong current password
- **GIVEN** an open administration screen
- **WHEN** the administrator enters a wrong current password and a new strong password and chooses "Change password"
- **THEN** Solvent says the current password is wrong and the old password still signs in

#### Scenario: Weak new password
- **GIVEN** an open administration screen
- **WHEN** the administrator enters the right current password and the new password "passwordpassword"
- **THEN** Solvent says the password is too easy to guess, changes nothing and the old password still signs in

#### Scenario: Other sign-ins end
- **GIVEN** an administrator signed in in two browsers
- **WHEN** one of them changes the password
- **THEN** the other browser's request to list accounts is refused with the status 401, and the first browser's is answered

#### Scenario: Wrong current passwords are limited
- **GIVEN** a signed-in administrator
- **WHEN** their browser sends 10 password changes with a wrong current password and then one with the right one
- **THEN** the last one is refused with the status 429 and the password is unchanged

#### Scenario: Passwords stay in the browser
- **GIVEN** an open administration screen
- **WHEN** the administrator changes the password
- **THEN** no request the browser sends contains the old or the new password
