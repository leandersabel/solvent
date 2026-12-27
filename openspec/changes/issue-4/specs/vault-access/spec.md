## ADDED Requirements

### Requirement: An idle vault locks
Solvent SHALL lock an open vault after 5 minutes without use, and MUST NOT offer a way to switch this off. Typing, clicking, touching and scrolling count as use.

#### Scenario: Left idle
- **GIVEN** an open vault with a holding
- **WHEN** 5 minutes pass without any use
- **THEN** the sign-in screen appears and the page contains no holding name or value

#### Scenario: Use keeps it open
- **GIVEN** an open vault
- **WHEN** the user types into a field every minute for 7 minutes
- **THEN** the vault is still open

#### Scenario: No way to switch it off
- **GIVEN** an open vault
- **WHEN** the user looks through every screen
- **THEN** none offers a setting for the idle lock

### Requirement: Leaving the page locks
Solvent SHALL lock an open vault when the page is closed or left.

#### Scenario: Leaving and coming back
- **GIVEN** an open vault with a holding
- **WHEN** the user opens another address in the same tab and then returns with the back button
- **THEN** Solvent asks for the password and the page contains no holding name or value

### Requirement: Unsaved input survives a lock
Solvent SHALL keep unsaved form input through a lock, MUST keep it unreadable while the vault is locked, and SHALL restore it when the same vault is opened again in the same page.

#### Scenario: Input restored
- **GIVEN** an open vault with the holding form filled in with the name "Car loan" and the value "-4200" but not saved
- **WHEN** the vault locks and the user opens the same vault again
- **THEN** the form holds "Car loan" and "-4200" again

#### Scenario: Input unreadable while locked
- **GIVEN** an open vault with the holding form filled in with the name "Car loan" and the value "-4200" but not saved
- **WHEN** the vault locks
- **THEN** the page, its form fields and the browser's storage do not contain "Car loan" or "-4200"

#### Scenario: Another vault
- **GIVEN** two accounts and an unsaved form of the first, locked
- **WHEN** the user opens the second vault
- **THEN** its form is empty
