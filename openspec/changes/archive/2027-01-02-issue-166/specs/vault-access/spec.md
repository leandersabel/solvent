## MODIFIED Requirements

### Requirement: Unsaved input survives a lock
Solvent SHALL keep unsaved form input through a lock, MUST keep it unreadable while the vault is locked, and SHALL restore it when the same vault is opened again in the same page. After unlocking, Solvent SHALL show the screen the user left, with the holding or recording that was open on it, after every lock. It SHALL open Overview after the page was closed or reloaded and when another account signs in. If the holding or recording that was open no longer exists, Solvent SHALL open Holdings or a new recording. While locked, the page MUST NOT reveal which holding or recording was open. Solvent MUST NOT keep a password typed in Settings.

#### Scenario: Input restored
- **GIVEN** an open vault with the holding form filled in with the name "Car loan" and the value "-4200" but not saved
- **WHEN** the vault locks and the user opens the same vault again
- **THEN** the holding form is shown and holds "Car loan" and "-4200" again

#### Scenario: Input unreadable while locked
- **GIVEN** an open vault with the holding form filled in with the name "Car loan" and the value "-4200" but not saved
- **WHEN** the vault locks
- **THEN** the page, its form fields and the browser's storage do not contain "Car loan" or "-4200"

#### Scenario: Recording input restored
- **GIVEN** an open vault with the holding "Zurich savings", and the user has chosen "Record values" and typed 5000 in the value field of "Zurich savings" without saving
- **WHEN** the vault locks and the user opens the same vault again
- **THEN** the recording is shown and the value field of "Zurich savings" holds 5000

#### Scenario: Recording input unreadable while locked
- **GIVEN** an open vault with the holding "Zurich savings", and the user has chosen "Record values" and typed 7318 in the value field of "Zurich savings" without saving
- **WHEN** the vault locks
- **THEN** the page, its form fields and the browser's storage do not contain "7318"

#### Scenario: Another vault
- **GIVEN** two accounts and an unsaved form of the first, locked
- **WHEN** the user opens the second vault
- **THEN** Overview is shown and the form is empty

#### Scenario: Screen returned
- **GIVEN** an open vault and the user on Settings
- **WHEN** the user locks the vault and opens it again
- **THEN** Settings is shown

#### Scenario: Holding returned
- **GIVEN** an open vault with the holdings "Zurich savings" and "Brokerage" and the user on the screen of "Brokerage"
- **WHEN** the vault locks and the user opens it again
- **THEN** the screen of "Brokerage" is shown

#### Scenario: Recording returned without input
- **GIVEN** an open vault with a recording of an earlier date, open on the recording screen, with nothing changed
- **WHEN** the vault locks and the user opens it again
- **THEN** that recording is shown

#### Scenario: Locked by the user
- **GIVEN** an open vault and the user on Over time
- **WHEN** the user chooses "Lock" and opens the vault again
- **THEN** Over time is shown

#### Scenario: Page reloaded
- **GIVEN** an open vault and the user on Settings
- **WHEN** the user reloads the page and opens the vault again
- **THEN** Overview is shown

#### Scenario: Holding gone
- **GIVEN** an open vault with the holding "Brokerage" open on its screen, locked, and "Brokerage" deleted in another browser
- **WHEN** the user opens the vault again
- **THEN** Holdings is shown

#### Scenario: Recording gone
- **GIVEN** an open vault with an existing recording open, locked, and that recording deleted in another browser
- **WHEN** the user opens the vault again
- **THEN** a new recording is shown

#### Scenario: Holding unreadable while locked
- **GIVEN** an open vault with the holding "Brokerage" open on its screen
- **WHEN** the vault locks
- **THEN** the page, its address and the browser's storage do not contain "Brokerage"

#### Scenario: Password not kept
- **GIVEN** an open vault and the text "correct horse battery" typed into "Current password" in Settings
- **WHEN** the vault locks and the user opens it again
- **THEN** Settings is shown and "Current password" is empty
