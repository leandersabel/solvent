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
