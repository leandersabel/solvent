## REMOVED Requirements

### Requirement: Older record versions are refused
**Reason**: The last save wins, so an older version replaces the stored one.

## ADDED Requirements

### Requirement: The last save wins
Solvent SHALL let a save from any device replace what another device saved for the same record, for every kind of record of the vault, without a message or a question. After a save, the device SHALL show what the other devices changed.

#### Scenario: Value corrected on two devices
- **GIVEN** a vault open on two devices with "Savings" recorded as 1000 for today
- **WHEN** the user corrects that value to 1200 on the first device and then to 1300 on the second
- **THEN** both succeed without a message and after the second save the first device shows 1300 once it saves anything

#### Scenario: Server keeps the newest save
- **GIVEN** a signed-in account that holds a record in version 1
- **WHEN** the browser sends that record again in version 1 with other contents
- **THEN** the server accepts it and the stored record has the other contents

#### Scenario: Other device's change shown after a save
- **GIVEN** a vault open on two devices
- **WHEN** the user adds the holding "Car" on the first device and then the holding "Savings" on the second
- **THEN** the second device shows both holdings without signing in again
