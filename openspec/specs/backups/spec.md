# backups Specification

## Purpose

Lets a user keep their own copy of their vault as one locked file and restore it, without a backup ever being a way into an account.

## Requirements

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

### Requirement: Restore a backup
Solvent SHALL let the signed-in user restore a backup file into their vault by entering the password the file is locked with. The restore MUST replace the whole vault, main currency included, and MUST NOT merge anything.

#### Scenario: Restore replaces everything
- **GIVEN** a backup of a vault in CHF with the holding "Savings" worth 1250, and a vault in EUR with the holding "Car" worth 9000 and a dimension "Liquidity"
- **WHEN** the user restores the file in the second vault
- **THEN** the vault shows only "Savings" with a net worth of 1250 in CHF, no "Car" and no "Liquidity"

#### Scenario: Restore into another account
- **GIVEN** a backup of anna's vault and a vault of ben
- **WHEN** ben restores the file and enters the password of the file
- **THEN** ben's vault shows what anna's vault held, and ben signs in afterwards with ben's own password

### Requirement: A restore does not outlive its vault
Solvent MUST NOT bring a vault back after it was locked during a restore.

#### Scenario: Locked during a restore
- **GIVEN** a backup file, an open vault and a restore that has not finished yet
- **WHEN** the vault locks and the restore then finishes
- **THEN** the sign-in screen stays and the page contains no holding name or value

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

### Requirement: A backup is not a way in
A backup MUST NOT give access to an account. Restoring MUST need a signed-in vault and MUST NOT change the password of the account it restores into.

#### Scenario: Not offered when signed out
- **GIVEN** nobody is signed in
- **WHEN** a person looks at the sign-in screen
- **THEN** there is no way to restore a backup

#### Scenario: Restore does not change the password
- **GIVEN** a backup locked with the password "first backup password", and a vault whose password is "second vault password"
- **WHEN** the user restores the file and signs in again
- **THEN** "second vault password" opens the vault and "first backup password" does not

#### Scenario: Server refuses without a session
- **GIVEN** nobody is signed in
- **WHEN** a request to replace records is sent to the server
- **THEN** the server refuses it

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

### Requirement: Restore repairs a damaged vault
Solvent SHALL let the user restore a backup into a vault that holds damaged records. The restored vault MUST hold no damaged record, and Solvent MUST then stop saying that records are damaged.

#### Scenario: Restore into a damaged vault
- **GIVEN** a backup of a vault with the holding "Savings", and the same vault now holding a damaged record and Solvent saying that 1 record is damaged
- **WHEN** the user restores the file
- **THEN** the vault shows "Savings" and Solvent no longer says that records are damaged

### Requirement: A restore leaves the vault consistent
Solvent SHALL leave a restored vault with a list of records that matches the records restored, so that the restored vault shows no missing, added or replaced records.

#### Scenario: Restore into a vault with missing records
- **GIVEN** a backup of a vault with the holding "Savings", and the same vault with a record removed from the server's storage and Solvent saying that 1 record is missing
- **WHEN** the user restores the backup
- **THEN** the vault shows "Savings" and Solvent no longer says that records are missing
