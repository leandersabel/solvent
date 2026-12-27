## ADDED Requirements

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
Solvent SHALL tell a refused sign-in how many seconds to wait before it tries again.

#### Scenario: Refused after too many wrong passwords
- **GIVEN** an account with the username "anna" and 10 wrong passwords within 15 minutes
- **WHEN** someone signs in as "anna" again
- **THEN** the refusal has the status 429 and a `Retry-After` header of 900 seconds
