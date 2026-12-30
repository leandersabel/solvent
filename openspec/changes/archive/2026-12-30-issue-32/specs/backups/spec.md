# Spec Delta

## MODIFIED Requirements

### Requirement: Download a backup
Solvent SHALL let the user download the whole vault as one file that only the password the vault has at that time opens, and the file MUST NOT contain anything of the vault in readable form.

#### Scenario: Download
- **GIVEN** an open vault with a holding "Savings" worth 1250
- **WHEN** the user downloads a backup from Settings
- **THEN** the browser receives one file, and the file does not contain the text "Savings" or "1250"

#### Scenario: Locked with the current password
- **GIVEN** a backup downloaded before the user changed the password, and another downloaded after
- **WHEN** the user restores each in turn into a vault, entering the password that was current when it was downloaded
- **THEN** both restore, and the second does not restore with the old password
