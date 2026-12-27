## ADDED Requirements

### Requirement: Size limits
Solvent MUST refuse a stored record larger than 64 KiB, and MUST refuse a new record once an account holds 50,000 records or 32 MiB of record data. A refusal SHALL leave the stored vault unchanged.

#### Scenario: Record too large
- **GIVEN** a signed-in account
- **WHEN** the browser sends a record of more than 64 KiB
- **THEN** the server refuses it and the account's records are unchanged

#### Scenario: Account full
- **GIVEN** a signed-in account that holds 32 MiB of record data
- **WHEN** the browser sends one more new record
- **THEN** the server refuses it with the status 413 and the account's records are unchanged

#### Scenario: Too many records
- **GIVEN** a signed-in account that holds 50,000 records
- **WHEN** the browser sends one more new record
- **THEN** the server refuses it with the status 413 and the account's records are unchanged

#### Scenario: Changing a record in a full account
- **GIVEN** a signed-in account that holds 50,000 records
- **WHEN** the browser sends a newer version of a record it already holds
- **THEN** the server accepts it

### Requirement: A sign-in lasts 12 hours
Solvent SHALL end a sign-in 12 hours after it began, and the user MUST sign in again to go on.

#### Scenario: Within 12 hours
- **GIVEN** a person who signed in 11 hours ago
- **WHEN** their browser asks for the vault's records
- **THEN** the server sends them

#### Scenario: After 12 hours
- **GIVEN** a person who signed in 12 hours ago
- **WHEN** their browser asks for the vault's records
- **THEN** the server refuses with the status 401 and sends no record

### Requirement: No client address in logs
Solvent MUST NOT write a client's address to any log, however the server is started.

#### Scenario: Built-in server
- **GIVEN** the server started with `solvent serve`
- **WHEN** a client sends requests, including a failed sign-in
- **THEN** nothing the server writes to its output or logs contains the client's address

#### Scenario: Container server
- **GIVEN** the server started as the container image starts it
- **WHEN** a client sends requests, including a failed sign-in
- **THEN** nothing the server writes to its output or logs contains the client's address
