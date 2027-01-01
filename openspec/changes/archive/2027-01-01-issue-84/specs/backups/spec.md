# Spec Delta

## ADDED Requirements

### Requirement: A restore leaves the vault consistent
Solvent SHALL leave a restored vault with a list of records that matches the records restored, so that the restored vault shows no missing, added or replaced records.

#### Scenario: Restore into a vault with missing records
- **GIVEN** a backup of a vault with the holding "Savings", and the same vault with a record removed from the server's storage and Solvent saying that 1 record is missing
- **WHEN** the user restores the backup
- **THEN** the vault shows "Savings" and Solvent no longer says that records are missing
