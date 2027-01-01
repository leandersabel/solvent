## ADDED Requirements

### Requirement: A locked vault leaves nothing readable in memory
Solvent MUST NOT keep holding names or values, or a password typed to create a vault or to change the password, in the memory of the page once the vault is locked.

#### Scenario: Memory after a lock
- **GIVEN** an open vault with a holding named "Memory holding" valued 6419731
- **WHEN** the vault locks
- **THEN** a snapshot of the page's memory holds neither "Memory holding" nor "6419731"

#### Scenario: Memory after creating a vault
- **GIVEN** a new vault created with a password
- **WHEN** the vault locks
- **THEN** a snapshot of the page's memory does not hold the password

#### Scenario: Memory after changing the password
- **GIVEN** an open vault whose password was changed to a new one
- **WHEN** the vault locks
- **THEN** a snapshot of the page's memory holds neither the old nor the new password
