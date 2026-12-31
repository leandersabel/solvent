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
Solvent MUST refuse to start with a secret key shorter than 32 characters or equal to the example in the README, and say so.

#### Scenario: Short secret
- **GIVEN** a machine where the secret key is "short-secret"
- **WHEN** the operator starts Solvent
- **THEN** Solvent stops with an error that names SOLVENT_SECRET and the minimum length

#### Scenario: Example secret
- **GIVEN** a machine where the secret key is the example from the README
- **WHEN** the operator starts Solvent
- **THEN** Solvent stops with an error that names SOLVENT_SECRET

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
