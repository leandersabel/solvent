## ADDED Requirements

### Requirement: Restore repairs a damaged vault
Solvent SHALL let the user restore a backup into a vault that holds damaged records. The restored vault MUST hold no damaged record, and Solvent MUST then stop saying that records are damaged.

#### Scenario: Restore into a damaged vault
- **GIVEN** a backup of a vault with the holding "Savings", and the same vault now holding a damaged record and Solvent saying that 1 record is damaged
- **WHEN** the user restores the file
- **THEN** the vault shows "Savings" and Solvent no longer says that records are damaged
