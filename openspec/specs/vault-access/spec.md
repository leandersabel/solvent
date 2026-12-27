# vault-access Specification

## Purpose

Lets an invited person create a vault that only their password opens, and keeps its contents unreadable to everyone else, the server included.

## Requirements

### Requirement: Accounts need an invite
Solvent SHALL create an account only through an invite link that has not been used or expired. Whoever runs the server creates an invite link on that machine.

#### Scenario: Valid invite
- **GIVEN** an unused invite link
- **WHEN** a person opens it
- **THEN** Solvent offers to create a vault

#### Scenario: Used invite
- **GIVEN** an invite link that already created an account
- **WHEN** a person opens it
- **THEN** Solvent says the link is not valid and offers no way to create a vault

#### Scenario: Expired invite
- **GIVEN** an invite link past its expiry
- **WHEN** a person opens it
- **THEN** Solvent says the link is not valid and offers no way to create a vault

### Requirement: Creating a vault
Solvent SHALL create a vault from a username, a password and a main currency.

#### Scenario: Vault created
- **GIVEN** an unused invite link
- **WHEN** the person enters a free username and a strong password, chooses CHF as the main currency, confirms that a lost password cannot be recovered and submits
- **THEN** the empty vault is open and shows a net worth of 0 in CHF

#### Scenario: Username taken
- **GIVEN** an account with the username "anna" and an unused invite link
- **WHEN** the person tries to create a vault with the username "Anna"
- **THEN** Solvent says the username is taken, creates nothing and the invite link stays usable

### Requirement: Lost password warning
Solvent MUST NOT create a vault until the user confirms that nobody can recover a lost password.

#### Scenario: Not confirmed
- **GIVEN** a completed form for a new vault without the confirmation
- **WHEN** the person submits it
- **THEN** no vault is created and Solvent asks for the confirmation

### Requirement: Password strength
Solvent MUST refuse a new password that is shorter than 12 characters or easy to guess, and SHALL NOT demand particular kinds of characters.

#### Scenario: Short password
- **WHEN** a person tries to create a vault with an 11 character password
- **THEN** no vault is created and Solvent says the password is too short

#### Scenario: Guessable password
- **WHEN** a person tries to create a vault with the password "passwordpassword"
- **THEN** no vault is created and Solvent says the password is too easy to guess

#### Scenario: Long phrase in lower case
- **WHEN** a person creates a vault with the password "copper lantern drifts past seven quiet harbors"
- **THEN** the vault is created

### Requirement: Opening a vault
Solvent SHALL open a vault with its username and password.

#### Scenario: Correct password
- **GIVEN** a locked vault that holds a holding
- **WHEN** the user signs in with the right username and password
- **THEN** the vault is open and shows that holding

#### Scenario: Wrong password and unknown username
- **GIVEN** an account with the username "anna"
- **WHEN** someone signs in as "anna" with a wrong password, and then with a username that does not exist
- **THEN** both attempts show the same message, and the server's answers have the same status and the same fields

### Requirement: Limited sign-in attempts
Solvent SHALL refuse further sign-in attempts for a username after 10 wrong passwords within 15 minutes.

#### Scenario: Too many wrong passwords
- **GIVEN** an account with the username "anna"
- **WHEN** someone signs in as "anna" with a wrong password 10 times and then with the right password
- **THEN** the server refuses the last attempt with the status 429 and no session starts

### Requirement: Locking a vault
Solvent SHALL let the user lock an open vault at any moment.

#### Scenario: Lock
- **GIVEN** an open vault with a holding
- **WHEN** the user locks it
- **THEN** the sign-in screen appears and the page contains no holding name or value

#### Scenario: Reload
- **GIVEN** an open vault
- **WHEN** the user reloads the page
- **THEN** Solvent asks for the password again

### Requirement: Nothing on the device opens a vault
Solvent MUST NOT store a password, a key or readable vault contents on the device.

#### Scenario: Browser storage
- **GIVEN** an open vault with a holding
- **WHEN** the browser's local storage, session storage, databases and caches are inspected
- **THEN** they hold no password, no key, no holding name and no value

### Requirement: The server cannot read a vault
The password and readable vault contents MUST NOT leave the browser.

#### Scenario: Requests
- **WHEN** a user creates a vault, adds the holding "Zurich savings" worth 98765.43 and signs in again
- **THEN** no request the browser sends contains the password, "Zurich savings" or "98765.43"

#### Scenario: Database
- **GIVEN** a vault with the holding "Zurich savings" worth 98765.43
- **WHEN** the server's database files are searched
- **THEN** they do not contain the password, "Zurich savings" or "98765.43"

### Requirement: Vaults are separate
Solvent MUST NOT give one account the stored data of another, not even encrypted.

#### Scenario: Two accounts
- **GIVEN** two accounts, one of which has a holding
- **WHEN** the other one signs in
- **THEN** its vault is empty and the server sends it no records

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

### Requirement: Changes come from Solvent's own page
Solvent MUST refuse a request that changes data unless it carries the header `X-Solvent-Request: 1`, so that another site cannot make a browser change a vault.

#### Scenario: Request without the header
- **GIVEN** a signed-in account
- **WHEN** a request that changes data arrives without the header `X-Solvent-Request: 1`
- **THEN** the server refuses it with the status 403 and the account's records are unchanged

### Requirement: Safe response headers
Solvent SHALL send every response with a content security policy that allows no inline script and no framing, a strict transport security header, `X-Content-Type-Options: nosniff` and `Referrer-Policy: no-referrer`. It SHALL allow no other site to read its responses, and its main page and every answer of the API MUST NOT be cached.

#### Scenario: Main page
- **WHEN** a browser requests the main page
- **THEN** the response carries the four headers, forbids caching and carries no `Access-Control-Allow-Origin` header

### Requirement: Older record versions are refused
Solvent MUST refuse a record whose version is not newer than the stored one, so that an outdated browser tab cannot overwrite newer data.

#### Scenario: Same version sent again
- **GIVEN** a signed-in account that holds a record in version 1
- **WHEN** the browser sends that record again in version 1 with other contents
- **THEN** the server refuses it with the status 409 and the stored record is unchanged

### Requirement: Retry hint
Solvent SHALL tell a refused sign-in how many seconds remain until the username can be tried again, which is never more than 15 minutes.

#### Scenario: Refused after too many wrong passwords
- **GIVEN** an account with the username "anna" and 10 wrong passwords within 15 minutes
- **WHEN** someone signs in as "anna" again
- **THEN** the refusal has the status 429 and a `Retry-After` header of at most 900 and more than 800 seconds
