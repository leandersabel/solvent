## MODIFIED Requirements

### Requirement: Limited sign-in attempts
Solvent SHALL refuse sign-in for a username after 10 wrong passwords within 15 minutes, until the oldest of them is older than 15 minutes, and for 15 minutes after 20 wrong passwords within 60 minutes. An attempt during a refusal MUST NOT extend it.

#### Scenario: Too many wrong passwords
- **GIVEN** an account with the username "anna"
- **WHEN** someone signs in as "anna" with a wrong password 10 times and then with the right password
- **THEN** the server refuses the last attempt with the status 429 and no session starts

#### Scenario: Refusal ends when the oldest wrong password is 15 minutes old
- **GIVEN** an account with the username "anna" and 10 wrong passwords, the oldest of them 15 minutes and 1 second ago
- **WHEN** someone signs in as "anna" with the right password
- **THEN** the sign-in succeeds

#### Scenario: Twenty wrong passwords within an hour
- **GIVEN** an account with the username "anna" and 20 wrong passwords within the last 60 minutes, the newest of them just now
- **WHEN** someone signs in as "anna" with the right password 14 minutes later, and again 16 minutes later
- **THEN** the first attempt is refused with the status 429 and the second one succeeds

#### Scenario: Attempts during a refusal
- **GIVEN** an account with the username "anna" refused after 10 wrong passwords
- **WHEN** someone keeps signing in as "anna" during the refusal
- **THEN** the refusal ends at the same moment as it would have without those attempts

### Requirement: Retry hint
Solvent SHALL tell a refused sign-in how many seconds remain until it can be tried again, which is never more than 15 minutes.

#### Scenario: Refused after too many wrong passwords
- **GIVEN** an account with the username "anna" and 10 wrong passwords within 15 minutes
- **WHEN** someone signs in as "anna" again
- **THEN** the refusal has the status 429 and a `Retry-After` header of at most 900 and more than 800 seconds

#### Scenario: Refused connection
- **GIVEN** a connection that has just entered 30 wrong passwords
- **WHEN** it signs in again
- **THEN** the refusal has the status 429 and a `Retry-After` header of at most 900 and more than 800 seconds

## ADDED Requirements

### Requirement: Limited sign-in attempts per connection
Solvent SHALL refuse every sign-in from a connection for 15 minutes after 30 wrong passwords from it within 15 minutes, whichever usernames they named.

#### Scenario: Many usernames from one connection
- **GIVEN** a connection that has entered 30 wrong passwords within 15 minutes for different usernames
- **WHEN** it signs in with the right username and password
- **THEN** the server refuses it with the status 429 and no session starts

#### Scenario: Another connection
- **GIVEN** a connection that is refused after 30 wrong passwords
- **WHEN** a different connection signs in with the right username and password
- **THEN** the sign-in succeeds

#### Scenario: Refusal ends after 15 minutes
- **GIVEN** a connection that was refused 15 minutes and 1 second ago after 30 wrong passwords
- **WHEN** it signs in with the right username and password
- **THEN** the sign-in succeeds

### Requirement: Refusals reveal nothing
Solvent MUST NOT show through a sign-in answer whether a username exists, before, during or after a refusal.

#### Scenario: Refusal of an existing and of an unknown username
- **GIVEN** an account with the username "anna"
- **WHEN** someone enters a wrong password 10 times for "anna" and 10 times for a username that does not exist, and then tries both again
- **THEN** both are refused with the same status, the same fields and the same message, and a `Retry-After` header of the same size

### Requirement: Only wrong passwords count
Solvent SHALL count only a wrong password toward a limit. A refused or malformed sign-in MUST NOT count.

#### Scenario: Malformed sign-ins
- **WHEN** someone sends 30 sign-ins without a password or with a malformed one, and then signs in with the right username and password
- **THEN** the sign-in succeeds

### Requirement: Connections are told apart without a readable address
Solvent MUST NOT store a readable client address. It SHALL use the address of the connection itself, or, when the operator declares N trusted proxies, the Nth entry from the right of `X-Forwarded-For`, and no other forwarded header. Addresses of one IPv6 /64 network SHALL count as one connection, and an IPv4 address written as IPv6 as the IPv4 address.

#### Scenario: Database holds no address
- **WHEN** someone enters a wrong password
- **THEN** the server's database files do not contain the client's address in any readable form

#### Scenario: Trusted proxy
- **GIVEN** the server told to trust 1 proxy and a connection refused after 30 wrong passwords
- **WHEN** a sign-in arrives from that connection with an `X-Forwarded-For` header of "203.0.113.9, 198.51.100.4", and another one with "203.0.113.9, 198.51.100.5"
- **THEN** the first is refused and the second is not, because the last entry counts

#### Scenario: Forwarded header ignored without a trusted proxy
- **GIVEN** the server told to trust no proxy and a connection refused after 30 wrong passwords
- **WHEN** a sign-in arrives from that connection with an `X-Forwarded-For` header of another address
- **THEN** it is refused

#### Scenario: Same IPv6 network
- **GIVEN** the server told to trust 1 proxy and the address 2001:db8:1:2::1 refused after 30 wrong passwords
- **WHEN** a sign-in arrives from 2001:db8:1:2:ffff::9, and another one from 2001:db8:1:3::1
- **THEN** the first is refused and the second is not

#### Scenario: IPv4 written as IPv6
- **GIVEN** the server told to trust 1 proxy and the address 203.0.113.9 refused after 30 wrong passwords
- **WHEN** a sign-in arrives from ::ffff:203.0.113.9
- **THEN** it is refused

### Requirement: Traces of failed attempts are deleted
Solvent MUST delete the trace of a failed sign-in attempt from its database once the last limit that needs it has passed.

#### Scenario: Limits passed
- **GIVEN** a wrong password entered 61 minutes ago
- **WHEN** 30 seconds have passed
- **THEN** the database holds no trace of that attempt, of its username or of its connection

#### Scenario: Limit still running
- **GIVEN** a wrong password entered 30 minutes ago
- **WHEN** 30 seconds have passed
- **THEN** that attempt still counts toward the limit per username

### Requirement: A refusal is logged
Solvent SHALL write one warning to its log when a username or a connection becomes refused. It names the kind of limit and, for a username, the name, and no address.

#### Scenario: Username locked
- **WHEN** someone enters a wrong password 10 times for "anna"
- **THEN** the log holds exactly one warning that names a username limit and "anna"

#### Scenario: Connection locked
- **WHEN** a connection enters 30 wrong passwords
- **THEN** the log holds exactly one warning that names a connection limit, and it contains no address

### Requirement: Limits are operator settings
Solvent SHALL read every number of these limits from the operator's settings, with the values named above as defaults.

#### Scenario: Setting changed
- **GIVEN** the server started with the limit per username set to 3
- **WHEN** someone enters a wrong password 3 times for an account and then the right one
- **THEN** the server refuses the last attempt with the status 429
