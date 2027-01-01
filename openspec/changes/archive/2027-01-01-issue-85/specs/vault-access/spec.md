# Spec Delta

## ADDED Requirements

### Requirement: Open sign-ins are listed
Solvent SHALL show a signed-in user in Settings the open sign-ins of their account, each with the time it began, and mark the current one. It MUST name no device, address or browser, and the server MUST NOT send any. A sign-in that has ended MUST NOT be listed.

#### Scenario: Two sign-ins
- **GIVEN** a user signed in in two browsers
- **WHEN** the user opens Settings in the first browser
- **THEN** Settings lists 2 sign-ins, each with the time it began, and marks exactly one of them as the current one

#### Scenario: Nothing names a device
- **GIVEN** a user signed in in two browsers
- **WHEN** the first browser asks for the list of sign-ins
- **THEN** each entry holds only an id, the time it began and whether it is the current one

#### Scenario: Ended sign-in not listed
- **GIVEN** a user signed in in two browsers, the second of which signed out
- **WHEN** the user opens Settings in the first browser
- **THEN** Settings lists 1 sign-in

### Requirement: Ending sign-ins
Solvent SHALL let a signed-in user end one of the open sign-ins of their account, or all of them including the current one, after entering the password. Wrong passwords count toward the sign-in limits. An ended sign-in MUST be refused from then on, and its vault locks on its next contact with the server. The password MUST NOT leave the browser.

#### Scenario: End one sign-in
- **GIVEN** a user signed in in two browsers
- **WHEN** the user opens Settings in the first browser, chooses "End" at the other sign-in, enters the password in "Password" and confirms with "Confirm end sign-in"
- **THEN** Solvent lists 1 sign-in, and the second browser's request for the vault's records is refused with the status 401

#### Scenario: End all sign-ins
- **GIVEN** a user signed in in two browsers
- **WHEN** the user chooses "End all sign-ins" in the first browser, enters the password in "Password" and confirms with "Confirm end sign-in"
- **THEN** the sign-in screen appears in the first browser, both browsers' requests for the vault's records are refused with the status 401, and the user can sign in again

#### Scenario: End the current sign-in
- **GIVEN** a user signed in in two browsers
- **WHEN** the user ends the current sign-in in the first browser with the password
- **THEN** the sign-in screen appears in the first browser and the second browser's request for the vault's records is answered

#### Scenario: Ended sign-in locks on its next contact
- **GIVEN** a vault open in a second browser with a holding, whose sign-in the first browser ended
- **WHEN** the user records a value in the second browser
- **THEN** the sign-in screen appears there and the page contains no holding name or value

#### Scenario: Wrong password
- **GIVEN** a user signed in in two browsers
- **WHEN** the user tries to end the other sign-in with a wrong password
- **THEN** Solvent says the password is wrong and both sign-ins are still answered

#### Scenario: Not confirmed
- **GIVEN** a user signed in in two browsers
- **WHEN** the user chooses "End" at the other sign-in and then "Cancel"
- **THEN** both sign-ins are still answered

#### Scenario: Wrong passwords are limited
- **GIVEN** a signed-in user
- **WHEN** their browser asks to end all sign-ins with a wrong password 10 times and then with the right one
- **THEN** the last one is refused with the status 429 and the sign-ins remain

#### Scenario: Another account's sign-in
- **GIVEN** two accounts with one sign-in each
- **WHEN** the first account asks to end the id of the second account's sign-in with its own password
- **THEN** the server ends nothing and the second account's sign-in is still answered

#### Scenario: Password stays in the browser
- **GIVEN** an open vault
- **WHEN** the user ends a sign-in
- **THEN** no request the browser sends contains the password
