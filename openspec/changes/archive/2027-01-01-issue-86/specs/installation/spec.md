## ADDED Requirements

### Requirement: Serve HTTPS with an own certificate
Solvent SHALL serve HTTPS itself when the operator provides a certificate and its key. When the certificate file changes on disk, Solvent MUST use the new one for new connections without a restart. When the certificate or key cannot be read or do not match, Solvent MUST refuse to start and the log MUST say why. If a renewed certificate cannot be read, Solvent MUST go on with the last good one and the log MUST say why.

#### Scenario: HTTPS with a provided certificate
- **GIVEN** a certificate and key for localhost and the secret key
- **WHEN** the operator starts Solvent with the certificate and key
- **THEN** the sign-in page opens over HTTPS and is not served over plain HTTP on that port

#### Scenario: Renewed certificate is taken over
- **GIVEN** Solvent serving HTTPS with a certificate
- **WHEN** the operator replaces the certificate and key files with a renewed pair
- **THEN** new connections receive the renewed certificate without a restart

#### Scenario: Unreadable certificate
- **GIVEN** a certificate path that names a file that is not a certificate
- **WHEN** the operator starts Solvent with it
- **THEN** Solvent stops and the log names the file and says it cannot be read

#### Scenario: Renewed certificate is broken
- **GIVEN** Solvent serving HTTPS with a certificate
- **WHEN** the certificate file is replaced by one that cannot be read
- **THEN** connections still receive the earlier certificate and the log says why the new one was not taken over

### Requirement: Serve HTTPS with Let's Encrypt
Solvent SHALL, when the operator names a domain for Let's Encrypt, get a certificate for it, serve HTTPS with it and renew it before it expires, without further action. Solvent MUST contact Let's Encrypt only when the operator has chosen it. When a certificate cannot be fetched or renewed, the log MUST say why, and Solvent MUST go on with a valid certificate it already has.

#### Scenario: Certificate fetched at first start
- **GIVEN** a domain that leads to Solvent and a Let's Encrypt test server
- **WHEN** the operator starts Solvent with that domain chosen
- **THEN** Solvent fetches a certificate for the domain and serves the sign-in page over HTTPS with it

#### Scenario: Certificate renewed by itself
- **GIVEN** Solvent serving HTTPS with a Let's Encrypt certificate that is close to expiry
- **WHEN** Solvent checks its certificate
- **THEN** it fetches a new one and new connections receive it without a restart

#### Scenario: Fetching fails
- **GIVEN** a domain for which Let's Encrypt refuses a certificate
- **WHEN** the operator starts Solvent with that domain chosen
- **THEN** the log says why no certificate was obtained

#### Scenario: No contact unless chosen
- **GIVEN** Solvent started without a domain for Let's Encrypt
- **WHEN** it runs
- **THEN** it makes no connection to Let's Encrypt

### Requirement: HTTPS is optional
Solvent MUST still serve plain HTTP, for use behind a reverse proxy, when no certificate and no domain is chosen, and the secret key MUST remain the only required setting. The operator MUST NOT choose both ways at once; Solvent refuses to start and says so.

#### Scenario: Plain HTTP without HTTPS settings
- **GIVEN** a machine where only the secret key is set
- **WHEN** the operator starts Solvent
- **THEN** the sign-in page is served over plain HTTP

#### Scenario: Both ways chosen
- **GIVEN** a certificate with its key and a Let's Encrypt domain
- **WHEN** the operator starts Solvent with both
- **THEN** Solvent stops with an error that says only one may be chosen

### Requirement: README states what Let's Encrypt needs
The README SHALL say that Let's Encrypt needs a public domain that leads to Solvent and can be reached from the internet, and SHALL name Let's Encrypt among the outside contacts.

#### Scenario: README names the needs
- **GIVEN** the README
- **WHEN** an operator reads how to serve HTTPS
- **THEN** it names the public domain and reachability from the internet, and Let's Encrypt as an outside contact
