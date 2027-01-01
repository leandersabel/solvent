## ADDED Requirements

### Requirement: A new sign-in replaces the previous one
Solvent SHALL end the sign-in a browser presents when it signs in again, and every sign-in MUST get a new token. The ended token MUST be refused.

#### Scenario: Signing in again
- **GIVEN** a user who signed in and keeps the first cookie
- **WHEN** they sign in again in the same browser and request the vault's records with the first cookie
- **THEN** the server refuses it with the status 401, and the cookie of the second sign-in is answered

#### Scenario: Another browser stays signed in
- **GIVEN** a user signed in in two browsers
- **WHEN** one of them signs in again
- **THEN** the other browser's request for the vault's records is still answered

### Requirement: Session cookie
Solvent SHALL name its session cookie `__Host-solvent_session` and set it with `Secure`, `HttpOnly`, `SameSite=Lax` and the path `/`. The answer that deletes the cookie MUST carry `Secure` too.

#### Scenario: Cookie set
- **WHEN** a user signs in
- **THEN** the cookie is named `__Host-solvent_session`, carries `Secure`, `HttpOnly`, `SameSite=Lax` and `Path=/`, and has no `Domain`

#### Scenario: Cookie deleted
- **GIVEN** a signed-in user
- **WHEN** they sign out
- **THEN** the answer deletes the cookie `__Host-solvent_session` and carries `Secure`

## MODIFIED Requirements

### Requirement: Changing the password
Solvent SHALL let a signed-in user change their password after entering the current one. The new password MUST meet the password strength rule. The vault's contents MUST stay readable with the new password and MUST NOT be readable with the old one. Every other sign-in of the account MUST end, and the current one goes on with a new token while the old token is refused. Wrong current passwords count toward the same sign-in limits as wrong passwords at sign-in. Neither password MUST leave the browser.

#### Scenario: Password changed
- **GIVEN** an open vault with the holding "Zurich savings"
- **WHEN** the user opens Settings, enters the current password and a new strong password in "Current password" and "New password", and chooses "Change password"
- **THEN** Solvent says the password was changed, the vault stays open, and after locking, the new password opens the vault with "Zurich savings" and the old one does not

#### Scenario: Wrong current password
- **GIVEN** an open vault
- **WHEN** the user enters a wrong current password and a new strong password and chooses "Change password"
- **THEN** Solvent says the current password is wrong and the old password still opens the vault

#### Scenario: Weak new password
- **GIVEN** an open vault
- **WHEN** the user enters the right current password and the new password "passwordpassword"
- **THEN** Solvent says the password is too easy to guess, changes nothing and the old password still opens the vault

#### Scenario: Other sign-ins end
- **GIVEN** a user signed in in two browsers
- **WHEN** one of them changes the password
- **THEN** the other browser's request for the vault's records is refused with the status 401, and the first browser's is answered

#### Scenario: Current sign-in gets a new token
- **GIVEN** a signed-in user who keeps the cookie
- **WHEN** they change the password
- **THEN** the answer sets a different cookie, a request with the old cookie is refused with the status 401 and a request with the new one is answered

#### Scenario: Wrong current passwords are limited
- **GIVEN** a signed-in user
- **WHEN** their browser sends 10 password changes with a wrong current password and then one with the right one
- **THEN** the last one is refused with the status 429 and the password is unchanged

#### Scenario: Key not wrapped again
- **GIVEN** a signed-in account
- **WHEN** the browser sends a password change whose wrapped data key is the one already stored
- **THEN** the server refuses it and the old password still opens the vault

#### Scenario: Passwords stay in the browser
- **GIVEN** an open vault
- **WHEN** the user changes the password
- **THEN** no request the browser sends contains the old or the new password

### Requirement: Safe response headers
Solvent SHALL send every response, including one the built-in server writes itself such as 400 and 431, with a content security policy that allows no inline script and no framing, a strict transport security header that includes subdomains, `X-Content-Type-Options: nosniff` and `Referrer-Policy: no-referrer`. It SHALL allow no other site to read its responses, and its main page and every answer of the API MUST NOT be cached.

#### Scenario: Main page
- **WHEN** a browser requests the main page
- **THEN** the response carries the four headers, the transport security header includes `includeSubDomains`, caching is forbidden and there is no `Access-Control-Allow-Origin` header

#### Scenario: Answer written by the server itself
- **WHEN** a client sends a request that the built-in server refuses before Solvent sees it, such as a request with headers too large for the status 431
- **THEN** the response carries the four headers
