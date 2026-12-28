# holdings Specification

## Purpose

Holds what a user owns and owes, with the values the user records for each holding over time.

## Requirements

### Requirement: Adding a holding
Solvent SHALL let the user add a holding with a name, a value in the main currency and the date of that value. The date starts as today.

#### Scenario: Holding added
- **GIVEN** an open vault with CHF as the main currency
- **WHEN** the user adds the holding "Savings" with the value 1000
- **THEN** the list of holdings shows "Savings" with the value 1000 and today as its date

#### Scenario: Past date
- **WHEN** the user adds the holding "Savings" with the value 1000 for a date three years ago
- **THEN** the list of holdings shows "Savings" with that date

#### Scenario: Future date
- **WHEN** the user tries to add a holding with a value for tomorrow
- **THEN** nothing is added and Solvent says the date cannot be in the future

#### Scenario: Missing name
- **WHEN** the user tries to add a holding without a name
- **THEN** nothing is added and Solvent asks for a name

#### Scenario: Not a number
- **WHEN** the user tries to add a holding with the value "abc"
- **THEN** nothing is added and Solvent asks for a number

### Requirement: Debts
Solvent SHALL treat a holding with a negative value as a debt.

#### Scenario: Debt added
- **WHEN** the user adds the holding "Mortgage" with the value -500000
- **THEN** the list of holdings shows "Mortgage" with a negative value

### Requirement: Holdings are kept
Solvent SHALL keep every holding and value across locking and signing in.

#### Scenario: Signing in on another browser
- **GIVEN** a vault with the holding "Savings" worth 1000
- **WHEN** the user signs in from another browser
- **THEN** the list of holdings shows "Savings" with the value 1000

#### Scenario: Saving fails
- **GIVEN** an open vault while the server cannot be reached
- **WHEN** the user adds a holding
- **THEN** Solvent says it was not saved, the list does not show it and the form keeps what the user entered

### Requirement: Numbers as people write them
Solvent SHALL accept a value written with a comma or a point as the decimal mark, and with apostrophes or spaces between digit groups, and MUST keep it exactly as entered.

#### Scenario: Grouped numbers with either decimal mark
- **GIVEN** a vault without holdings
- **WHEN** the user adds the holding "First" with the value "1 000,50" and the holding "Second" with the value "1'000.50"
- **THEN** both holdings are added and the net worth shows 2001

### Requirement: Updating all holdings
Solvent SHALL let the user enter values for all active holdings on one date in one pass, with each holding's last value and its date in view. The date starts as today.

#### Scenario: Several values in one pass
- **GIVEN** an open vault with the holdings "Savings" worth 1000 and "Mortgage" worth -500000
- **WHEN** the user updates all holdings with 1200 for "Savings" and -490000 for "Mortgage"
- **THEN** the list of holdings shows "Savings" with 1200 and "Mortgage" with -490000, both with today as their date, and the net worth shows -488800

#### Scenario: Last values in view
- **GIVEN** an open vault with the holding "Savings" worth 1000 for a date a month ago
- **WHEN** the user starts updating all holdings
- **THEN** the row of "Savings" shows 1000 and that date

#### Scenario: Not a number
- **WHEN** the user tries to update a holding with the value "abc"
- **THEN** nothing is recorded and Solvent asks for a number

#### Scenario: Saving fails
- **GIVEN** an open vault while the server cannot be reached
- **WHEN** the user updates all holdings
- **THEN** Solvent says it was not saved and the form keeps what the user entered

### Requirement: Untouched holdings
Solvent SHALL record a value only for holdings the user gave one for, and MUST NOT count, flag or remind about the others.

#### Scenario: Holding left empty
- **GIVEN** an open vault with the holdings "Savings" worth 1000 and "Mortgage" worth -500000
- **WHEN** the user updates all holdings with 1200 for "Savings" only
- **THEN** "Mortgage" keeps its value and date, and nothing in the list or the update form flags or counts it as missing

### Requirement: Any past date
Solvent SHALL accept values for any past date, including dates before the holding was added.

#### Scenario: Before the holding was added
- **GIVEN** an open vault with the holding "Savings" worth 1000 for today
- **WHEN** the user updates all holdings for a date three years ago with 800 for "Savings"
- **THEN** the history of "Savings" shows 800 for that date and the list of holdings still shows 1000 for today

#### Scenario: Future date
- **WHEN** the user tries to update all holdings for tomorrow
- **THEN** nothing is recorded and Solvent says the date cannot be in the future

### Requirement: Correcting values
Solvent SHALL let the user correct or remove any recorded value, starting from the value exactly as entered.

#### Scenario: Value corrected
- **GIVEN** an open vault with the holding "Savings" and the value "1000.50"
- **WHEN** the user opens the history of "Savings" and starts correcting that value
- **THEN** the field shows "1000.50"
- **AND WHEN** the user changes it to 1100
- **THEN** the history and the list of holdings show 1100

#### Scenario: Value removed
- **GIVEN** an open vault with the holding "Savings" worth 1000 for today and 800 for a date three years ago
- **WHEN** the user removes the value for today
- **THEN** the list of holdings shows "Savings" with 800 and the date three years ago

#### Scenario: Correction kept
- **GIVEN** a corrected value
- **WHEN** the user signs in from another browser
- **THEN** the corrected value is shown

### Requirement: Renaming a holding
Solvent SHALL let the user rename a holding without changing its history.

#### Scenario: Holding renamed
- **GIVEN** an open vault with the holding "Savings" worth 1000
- **WHEN** the user renames it to "Emergency fund"
- **THEN** the list of holdings shows "Emergency fund" with the value 1000 and its date, and no "Savings"

### Requirement: Archiving a holding
Solvent SHALL set an archived holding to zero from the archive date and leave every earlier value unchanged.

#### Scenario: Holding archived
- **GIVEN** an open vault with the holdings "Savings" worth 1000 and "Cash" worth 200
- **WHEN** the user archives "Savings"
- **THEN** the net worth shows 200, "Savings" is no longer in the update form, and the archived holdings show "Savings" with its history

### Requirement: Deleting a holding
Solvent SHALL delete a holding with all its history once the user confirms.

#### Scenario: Deleted after confirming
- **GIVEN** an open vault with the holdings "Savings" worth 1000 and "Cash" worth 200
- **WHEN** the user deletes "Savings" and confirms
- **THEN** "Savings" is gone from the lists and the net worth shows 200, also after signing in again

#### Scenario: Not confirmed
- **WHEN** the user asks to delete "Savings" and does not confirm
- **THEN** "Savings" and its history remain
