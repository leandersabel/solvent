## ADDED Requirements

### Requirement: A restore outdates earlier sign-ins
Solvent MUST refuse every change to the records of an account, whether it saves, adds or deletes a record or replaces all of them, from a sign-in that loaded the records before the account's latest restore and has not loaded them since. The refusal MUST have the status 409 and leave the records unchanged. This MUST hold whatever versions the records have.

#### Scenario: Outdated device saves a changed record
- **GIVEN** two sign-ins of one account that both loaded a record in version 3, and a restore from the first that replaced the records with the same record in version 1
- **WHEN** the second sends that record in version 4
- **THEN** the server refuses it with the status 409 and the restored record is unchanged

#### Scenario: Outdated device adds a record
- **GIVEN** two sign-ins of one account that both loaded the records, and a restore from the first that removed a record
- **WHEN** the second sends a new record
- **THEN** the server refuses it with the status 409 and the account holds only the restored records

#### Scenario: Outdated device deletes a record
- **GIVEN** two sign-ins of one account that both loaded the records, and a restore from the first
- **WHEN** the second deletes a record
- **THEN** the server refuses it with the status 409 and the record is still there

#### Scenario: Outdated device loads again
- **GIVEN** two sign-ins of one account, and a restore from the first after both loaded the records
- **WHEN** the second loads the records and then sends a newer version of a restored record
- **THEN** the server sends the restored records and accepts the newer version

#### Scenario: Sign-in after a restore
- **GIVEN** a restore of an account's records
- **WHEN** the person signs in again and sends a newer version of a restored record
- **THEN** the server accepts it
