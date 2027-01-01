## ADDED Requirements

### Requirement: A damaged record does not block the vault
Solvent SHALL open a vault with every record it can read, even when other records cannot be read. Solvent MUST say how many records are damaged, on every screen of the open vault, for as long as any are. A vault without damaged records MUST NOT show the notice.

#### Scenario: One damaged record
- **GIVEN** a vault with the holdings "Savings" and "Car" where one further record of the vault is damaged
- **WHEN** the user signs in with the right username and password
- **THEN** the vault is open and shows "Savings" and "Car", and Solvent says that 1 record is damaged

#### Scenario: Several damaged records
- **GIVEN** a vault with the holding "Savings" where two further records of the vault are damaged
- **WHEN** the user signs in with the right username and password
- **THEN** the vault is open and shows "Savings", and Solvent says that 2 records are damaged

#### Scenario: Nothing damaged
- **GIVEN** a vault with the holding "Savings" and no damaged record
- **WHEN** the user signs in with the right username and password
- **THEN** the vault is open and Solvent says nothing about damaged records
