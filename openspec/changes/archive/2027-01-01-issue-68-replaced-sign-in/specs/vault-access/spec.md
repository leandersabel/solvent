## MODIFIED Requirements

### Requirement: Changing the password
Solvent SHALL let a signed-in user change their password after entering the current one. The new password MUST meet the password strength rule. The vault MUST open with the new password and not with the old one. Every other sign-in MUST end, and the current one goes on with a new token while the old token is refused. Wrong current passwords count toward the sign-in limits. Neither password MUST leave the browser.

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

#### Scenario: Current sign-in gets a new token
- **GIVEN** a signed-in user who keeps the cookie
- **WHEN** they change the password
- **THEN** the answer sets a different cookie, a request with the old cookie is refused with the status 401 and a request with the new one is answered

#### Scenario: Wrong current passwords are limited
- **GIVEN** a signed-in user
- **WHEN** their browser sends 10 password changes with a wrong current password and then one with the right one
- **THEN** the last one is refused with the status 429 and the password is unchanged

#### Scenario: Key not wrapped again
- **GIVEN** a signed-in account
- **WHEN** the browser sends a password change whose wrapped data key is the one already stored
- **THEN** the server refuses it and the old password still opens the vault

#### Scenario: Passwords stay in the browser
- **GIVEN** an open vault
- **WHEN** the user changes the password
- **THEN** no request the browser sends contains the old or the new password

#### Scenario: Replaced sign-in
- **GIVEN** a browser tab with the vault of one account open, in which another sign-in, of a second account, has replaced the browser's sign-in
- **WHEN** the tab sends a password change with the right current password of the first account
- **THEN** the server refuses it with the status 409, and neither account's password is changed

