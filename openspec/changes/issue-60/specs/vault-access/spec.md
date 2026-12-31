## MODIFIED Requirements

### Requirement: Size limits
Solvent MUST refuse a stored record larger than 64 KiB, and MUST refuse a new record once an account holds 50,000 records or 32 MiB of record data. It MUST also refuse a change to a stored record that makes the account's record data larger than 32 MiB. A refusal SHALL leave the stored vault unchanged.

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

#### Scenario: Malformed request that fails halfway
- **GIVEN** a signed-in account
- **WHEN** the browser sends a record whose version no database can store, and then a valid record
- **THEN** the server refuses the first, accepts the second, and the account holds only the second

#### Scenario: Changing a record in a full account
- **GIVEN** a signed-in account that holds 50,000 records
- **WHEN** the browser sends a newer version of a record it already holds
- **THEN** the server accepts it

#### Scenario: Growing a record beyond the size
- **GIVEN** a signed-in account that holds 32 MiB of record data
- **WHEN** the browser sends a newer version of a record it already holds that is larger than the stored one
- **THEN** the server refuses it with the status 413 and the stored record is unchanged

#### Scenario: Shrinking a record in a full account
- **GIVEN** a signed-in account that holds 32 MiB of record data
- **WHEN** the browser sends a newer version of a record it already holds that is smaller than the stored one
- **THEN** the server accepts it

## ADDED Requirements

### Requirement: Invite checked before hashing
Solvent MUST refuse the creation of an account with an invalid, used or expired invite with the status 403 before it hashes any password. Hashing the password of a valid invite MUST NOT stop other requests, and MUST wait for the same limited number of places as checking a password at sign-in, answering 503 when none becomes free.

#### Scenario: Made-up invite
- **GIVEN** a server with no invite
- **WHEN** a client sends a request to create an account with a made-up invite
- **THEN** the server answers 403 and no account exists

#### Scenario: Others are not held up
- **GIVEN** a server and 40 clients that keep sending requests to create an account with made-up invites
- **WHEN** a signed-in user asks for their records
- **THEN** the server answers within 500 milliseconds

### Requirement: Request bodies are limited
Solvent MUST refuse a request body larger than 16 KiB with the status 413, except for these routes. Saving one record MAY have a body of up to 128 KiB. Creating an account MAY have a body of up to 1 MiB. Saving all records of a signed-in account MAY have a body of up to 48 MiB. A request to save all records without a sign-in MUST be limited like any other route. A refused request SHALL change nothing.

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

### Requirement: Rate lookups are limited
Solvent MUST remember the rates found for a date for at least 10 minutes, so that further requests for that date make no new lookup. Solvent MUST run fewer rate lookups at the same time than it has threads to serve requests, and MUST answer a request that finds no free place at once with the status 503. A slow rate source MUST NOT stop requests that need no lookup.

#### Scenario: Same date again
- **GIVEN** a signed-in user whose rates for 2026-03-06 were just looked up
- **WHEN** the browser asks for the rates of 2026-03-06 again
- **THEN** the server answers with the same rates and asks the sources nothing

#### Scenario: Slow sources
- **GIVEN** rate sources that answer only after 8 seconds and a signed-in user
- **WHEN** the browser asks for the rates of 10 different dates at once and then for the user's records
- **THEN** some of the rate requests are answered 503 at once and the records arrive within 500 milliseconds
