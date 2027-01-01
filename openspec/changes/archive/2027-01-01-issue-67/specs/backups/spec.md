## MODIFIED Requirements

### Requirement: Download a backup
Solvent SHALL let the user download the whole vault as one file that only the password the vault has at that time opens, and the file MUST NOT contain anything of the vault in readable form. The file MUST carry an encrypted list of its records with their versions.

#### Scenario: Download
- **GIVEN** an open vault with a holding "Savings" worth 1250
- **WHEN** the user downloads a backup from Settings
- **THEN** the browser receives one file, and the file does not contain the text "Savings" or "1250"

#### Scenario: Locked with the current password
- **GIVEN** a backup downloaded before the user changed the password, and another downloaded after
- **WHEN** the user restores each in turn into a vault, entering the password that was current when it was downloaded
- **THEN** both restore, and the second does not restore with the old password

### Requirement: Restore is all or nothing
Solvent MUST complete a restore entirely or leave the vault exactly as it was. It MUST check the complete contents of the file before it sends anything, and refuse a file with a missing, added, exchanged or unusable record. After an unclear answer from the server it MUST read the vault again before it says whether the vault was restored. A file made without the list of records MUST still restore.

#### Scenario: Wrong password for the file
- **GIVEN** an open vault with a holding "Car" and a backup file
- **WHEN** the user restores the file with a wrong password
- **THEN** Solvent says the password does not open the file and the vault still holds "Car" only

#### Scenario: Damaged file
- **GIVEN** an open vault with a holding "Car" and a backup file with part of its content changed
- **WHEN** the user restores the file with its password
- **THEN** Solvent says the file cannot be restored and the vault still holds "Car" only

#### Scenario: Not a backup
- **GIVEN** an open vault with a holding "Car"
- **WHEN** the user restores a file that is not a backup
- **THEN** Solvent says the file is not a backup and the vault still holds "Car" only

#### Scenario: Record removed from the file
- **GIVEN** a backup of a vault with savings of 1500 and a mortgage of -500000, with the record of the mortgage's value removed, and a vault with a holding "Car"
- **WHEN** the user restores the file with its password
- **THEN** Solvent says the file cannot be restored and the vault still holds "Car" only

#### Scenario: Record replaced by an older one
- **GIVEN** a backup of a vault whose holding "Savings" was corrected after an earlier backup, with that record replaced by its version from the earlier backup, and a vault with a holding "Car"
- **WHEN** the user restores the file with its password
- **THEN** Solvent says the file cannot be restored and the vault still holds "Car" only

#### Scenario: Unusable contents
- **GIVEN** a backup that opens with its password but holds a holding without contents, and a vault with a holding "Car"
- **WHEN** the user restores the file with its password
- **THEN** Solvent says the file cannot be restored and the vault still holds "Car" only

#### Scenario: Unclear answer after the vault was replaced
- **GIVEN** a backup file and a vault with a holding "Car", and the connection is lost after the server replaced the records
- **WHEN** the user restores the file with its password
- **THEN** Solvent says the backup was restored and shows what the file held

#### Scenario: Unclear answer before the vault was replaced
- **GIVEN** a backup file and a vault with a holding "Car", and the connection is lost before the server replaced the records
- **WHEN** the user restores the file with its password
- **THEN** Solvent says the backup was not restored and the vault still holds "Car" only

### Requirement: Backups from other versions
Solvent SHALL restore a backup made by an older version, with or without the list of records, and MUST refuse one made by a newer version without changing the vault.

#### Scenario: File of an earlier version
- **GIVEN** a backup file made without the list of records, and a vault with a holding "Car"
- **WHEN** the user restores the file with its password
- **THEN** the vault holds what the file held

#### Scenario: File of a newer version
- **GIVEN** a backup file marked as made by a newer version, and a vault with a holding "Car"
- **WHEN** the user restores the file
- **THEN** Solvent says the file comes from a newer version and the vault still holds "Car" only
