# installation Specification

## Purpose

Lets someone run Solvent at home with Docker or through the TrueNAS screens, with few settings and a container that protects itself.

## Requirements

### Requirement: Few settings
Solvent SHALL start with only the secret key set. When the secret key is missing, it MUST refuse to start and name the missing setting.

#### Scenario: Only the secret
- **GIVEN** a machine where only the secret key is set
- **WHEN** the operator starts Solvent
- **THEN** Solvent serves its sign-in page

#### Scenario: Missing secret
- **GIVEN** a machine where the secret key is not set
- **WHEN** the operator starts Solvent
- **THEN** Solvent stops with an error that names SOLVENT_SECRET

### Requirement: Strong secret
Solvent MUST refuse to start with a secret key shorter than 32 characters, and say so.

#### Scenario: Short secret
- **GIVEN** a machine where the secret key is "short-secret"
- **WHEN** the operator starts Solvent
- **THEN** Solvent stops with an error that names SOLVENT_SECRET and the minimum length

### Requirement: Install with Docker
Solvent SHALL run from its container image with the secret key and a volume for its data as the only settings, and the operator SHALL be able to create the first administrator from inside the running container.

#### Scenario: Start from the image
- **GIVEN** the container image
- **WHEN** it runs with only the secret key and a volume for its data
- **THEN** the sign-in page opens on the published port

#### Scenario: First administrator from the container
- **GIVEN** a running container with no administrator
- **WHEN** the operator asks for the first administrator's invite link inside the container
- **THEN** Solvent prints a link that offers to create an administrator account

### Requirement: Install through the TrueNAS screens
Solvent SHALL come with an app definition that TrueNAS installs from its screens, asking for the secret key only, so that the first administrator is created from the app's own shell screen without a command line on the TrueNAS machine.

#### Scenario: App definition asks for the secret only
- **GIVEN** the TrueNAS app definition
- **WHEN** it is resolved with only the secret key set
- **THEN** it describes one Solvent container with a volume for its data and no other setting is asked for

#### Scenario: App definition without a secret
- **GIVEN** the TrueNAS app definition
- **WHEN** it is resolved without a secret key
- **THEN** it is refused with a message that names SOLVENT_SECRET

### Requirement: The container protects itself
The container MUST protect itself without any container option. It MUST NOT run as root, MUST contain no setuid or setgid file, MUST leave everything owned by root and read-only to the Solvent user except its data folder, and MUST run one server process that uses threads.

#### Scenario: Not root
- **GIVEN** a running container started with only the secret key and a volume
- **WHEN** the user of its server process is read
- **THEN** it is a number other than 0

#### Scenario: No setuid files
- **GIVEN** the container image
- **WHEN** its files are searched for the setuid and setgid bits
- **THEN** none has either

#### Scenario: Read-only except data
- **GIVEN** the container image
- **WHEN** the Solvent user tries to create a file in the application folder and in the data folder
- **THEN** the first fails and the second succeeds, and no file outside the data folder belongs to the Solvent user

#### Scenario: One process
- **GIVEN** a running container
- **WHEN** its processes are counted
- **THEN** there is exactly one server process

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
