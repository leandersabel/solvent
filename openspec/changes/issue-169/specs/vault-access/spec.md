## ADDED Requirements

### Requirement: A new password is typed twice
Solvent SHALL ask for a new password twice when creating a vault and when a user changes their password, in the fields "Password" and "Repeat password" when creating, and "New password" and "Repeat new password" when changing. Solvent MUST accept the password only if both entries are the same. Otherwise Solvent MUST say that the two passwords are not the same, change nothing and keep the other fields as typed. Fields that fill in a password manager MAY be filled by it. Signing in and restoring a backup MUST ask for a password once.

#### Scenario: Vault created with a repeated password
- **GIVEN** an unused invite link
- **WHEN** the person enters a free username and the same strong password in "Password" and "Repeat password", chooses CHF, confirms that a lost password cannot be recovered and submits
- **THEN** the empty vault is open

#### Scenario: Different passwords when creating a vault
- **GIVEN** an unused invite link
- **WHEN** the person enters the username "anna", a strong password in "Password", another strong password in "Repeat password", chooses CHF, confirms the lost password warning and submits
- **THEN** no vault is created, Solvent says the two passwords are not the same, the username and the currency are still filled in and the invite link stays usable

#### Scenario: Different new passwords when changing
- **GIVEN** an open vault
- **WHEN** the user enters the right current password, a strong password in "New password" and another in "Repeat new password" and chooses "Change password"
- **THEN** Solvent says the two passwords are not the same, the current password is still filled in, and the old password still opens the vault

#### Scenario: Password changed with a repeated password
- **GIVEN** an open vault
- **WHEN** the user enters the current password and the same strong password in "New password" and "Repeat new password" and chooses "Change password"
- **THEN** Solvent says the password was changed and after locking, the new password opens the vault

#### Scenario: Signing in asks once
- **GIVEN** the sign-in screen
- **THEN** it has one field for the password and no "Repeat password"
