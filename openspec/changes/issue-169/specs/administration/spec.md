## ADDED Requirements

### Requirement: An administrator's new password is typed twice
Solvent SHALL ask for a new password twice when creating an administrator and when an administrator changes their password, in the fields "Password" and "Repeat password" when creating, and "New password" and "Repeat new password" when changing. Solvent MUST accept the password only if both entries are the same. Otherwise Solvent MUST say that the two passwords are not the same, change nothing and keep the other fields as typed. Signing in MUST ask for a password once.

#### Scenario: Administrator created with a repeated password
- **GIVEN** an unused administrator invite link
- **WHEN** the person enters a free username and the same strong password in "Password" and "Repeat password" and submits
- **THEN** the administration screen is open

#### Scenario: Different passwords when creating an administrator
- **GIVEN** an unused administrator invite link
- **WHEN** the person enters the username "boss", a strong password in "Password", another strong password in "Repeat password" and submits
- **THEN** no account is created, Solvent says the two passwords are not the same and the username is still filled in

#### Scenario: Different new passwords when changing
- **GIVEN** an open administration screen
- **WHEN** the administrator enters the right current password, a strong password in "New password" and another in "Repeat new password" and chooses "Change password"
- **THEN** Solvent says the two passwords are not the same, the current password is still filled in, and the old password still signs in

#### Scenario: Password changed with a repeated password
- **GIVEN** an open administration screen
- **WHEN** the administrator enters the current password and the same strong password in "New password" and "Repeat new password" and chooses "Change password"
- **THEN** Solvent says the password was changed and after locking, the new password signs in
