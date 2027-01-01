## ADDED Requirements

### Requirement: Protection recorded in the backup
A backup file SHALL hold the settings of the password protection of its key, and Solvent MUST refuse to restore a file whose settings are weaker than those of a new vault. A file from an earlier version, without settings, MUST still restore.

#### Scenario: Settings in the file
- **GIVEN** an open vault
- **WHEN** the user downloads a backup
- **THEN** the file holds the settings of the password protection

#### Scenario: Weaker settings in the file
- **GIVEN** a backup file whose recorded settings are changed to a weaker protection
- **WHEN** the user restores it with its password
- **THEN** Solvent refuses the file and the vault stays as it was

#### Scenario: File of an earlier version
- **GIVEN** a backup file made before the settings were recorded
- **WHEN** the user restores it with its password
- **THEN** the vault is restored
