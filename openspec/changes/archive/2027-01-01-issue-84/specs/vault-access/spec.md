# Spec Delta

## ADDED Requirements

### Requirement: Missing, added and replaced records are noticed
Solvent SHALL compare the records the server sends with the encrypted list of records and versions the vault keeps, and MUST say, on every screen of the open vault for as long as it differs, how many records are missing, how many were added and how many were replaced by an earlier version. The vault MUST still open with every record that is readable. A vault that matches its list MUST NOT show the notice.

#### Scenario: Missing record
- **GIVEN** a vault with the holdings "Savings" and "Car", and a record of the vault removed from the server's storage
- **WHEN** the user signs in
- **THEN** the vault is open and Solvent says that 1 record is missing

#### Scenario: Added record
- **GIVEN** a vault with the holding "Savings" and two records added to the server's storage without the user
- **WHEN** the user signs in
- **THEN** the vault is open and Solvent says that 2 records were added

#### Scenario: Record replaced by an earlier version
- **GIVEN** a vault with the holding "Savings" whose value was corrected once, and the corrected value replaced in the server's storage by its earlier version
- **WHEN** the user signs in
- **THEN** the vault is open and Solvent says that 1 record was replaced by an earlier version

#### Scenario: Nothing differs
- **GIVEN** a vault with the holding "Savings" whose value was corrected and a second holding deleted
- **WHEN** the user signs in
- **THEN** the vault is open and Solvent says nothing about missing, added or replaced records

#### Scenario: Whole earlier state
- **GIVEN** a vault and a copy of the server's storage for it, a holding added after the copy, and the whole storage for the vault put back to the copy
- **WHEN** the user signs in
- **THEN** the vault is open and Solvent says nothing about missing, added or replaced records

### Requirement: A change and the list are stored together
Solvent MUST store each change to a record together with the new list of records, or neither. A change made while another device saved at the same time MUST NOT be stored with a list that lacks the other device's change, and a connection lost between two requests MUST NOT leave a list that differs from the records.

#### Scenario: Two devices save at the same time
- **GIVEN** a vault open on two devices
- **WHEN** both devices add a holding at the same time and the user then signs in again
- **THEN** both holdings are shown and Solvent says nothing about missing, added or replaced records

#### Scenario: Save refused
- **GIVEN** an open vault and a server that refuses to save a record
- **WHEN** the user records a value
- **THEN** the server keeps the records and the list as they were

#### Scenario: Connection lost after saving
- **GIVEN** an open vault with two holdings whose deletion needs several requests
- **WHEN** the connection is lost after some of those requests and the user signs in again
- **THEN** Solvent says nothing about missing, added or replaced records

### Requirement: Existing vaults get their list
Solvent SHALL give a vault that has no list of records the list of the records it finds, the next time the user opens it, and MUST NOT say anything about missing, added or replaced records at that first opening.

#### Scenario: Vault without a list
- **GIVEN** a vault with the holding "Savings" made before the list existed
- **WHEN** the user signs in, locks, removes a record from the server's storage and signs in again
- **THEN** the first opening says nothing about missing records and the second says that 1 record is missing

## MODIFIED Requirements

### Requirement: Request bodies are limited
Solvent MUST refuse a request body larger than 16 KiB with the status 413, except for these routes. Saving or deleting one record of a signed-in account with the new list of records MAY have a body of up to 8 MiB. Creating an account MAY have a body of up to 1 MiB. Saving all records of a signed-in account MAY have a body of up to 48 MiB. A request to save all records without a sign-in MUST be limited like any other route. A refused request SHALL change nothing.

#### Scenario: Large body to sign in
- **GIVEN** a server
- **WHEN** a client sends a sign-in request with a body of 1 MiB
- **THEN** the server answers 413

#### Scenario: Large body without a sign-in
- **GIVEN** a server and no sign-in
- **WHEN** a client sends a request to save all records with a body of 1 MiB
- **THEN** the server answers 413 or 401 and stores nothing

#### Scenario: Large body of a signed-in account
- **GIVEN** a signed-in account
- **WHEN** the browser saves all records with a body of 1 MiB that holds valid records
- **THEN** the server accepts it

#### Scenario: Body beyond every limit
- **GIVEN** a signed-in account
- **WHEN** the browser sends a body of 49 MiB to save all records
- **THEN** the server answers 413 and the account's records are unchanged

#### Scenario: Large list with one record
- **GIVEN** a signed-in account
- **WHEN** the browser saves one record with a list of records in a body of 1 MiB
- **THEN** the server accepts it

#### Scenario: Large body to save one record without a sign-in
- **GIVEN** a server and no sign-in
- **WHEN** a client sends a request to save one record with a body of 1 MiB
- **THEN** the server answers 413 or 401 and stores nothing
