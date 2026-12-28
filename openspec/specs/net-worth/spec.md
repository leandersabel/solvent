# net-worth Specification

## Purpose

Shows what everything in a vault adds up to in the main currency.

## Requirements

### Requirement: Net worth on the main screen
The main screen SHALL show the net worth in the main currency with total assets and total debts.

#### Scenario: Assets and debts
- **GIVEN** a vault in CHF with the holdings "House" worth 800000 and "Mortgage" worth -500000
- **WHEN** the main screen is shown
- **THEN** it shows a net worth of 300000, assets of 800000 and debts of 500000 in CHF

#### Scenario: Net worth is the largest element
- **GIVEN** an open vault with a holding
- **WHEN** the main screen is shown
- **THEN** no text on it is larger than the net worth

### Requirement: Figures in columns
Solvent SHALL align figures in a column to the right.

#### Scenario: Holdings of different size
- **GIVEN** a vault with holdings worth 5 and 1000000
- **WHEN** the main screen is shown
- **THEN** the right edges of both values are at the same position

### Requirement: Whole units
Solvent SHALL show money in whole units, round each figure on its own and count totals from the exact values.

#### Scenario: Exact total
- **GIVEN** a vault with two holdings worth 0.40 each
- **WHEN** the main screen is shown
- **THEN** each holding shows 0 and the net worth shows 1

#### Scenario: Cents that binary fractions cannot hold
- **GIVEN** a vault with holdings worth 0.10, 0.20 and 0.20
- **WHEN** the main screen is shown
- **THEN** the net worth shows 1

### Requirement: Works on a phone
Every screen SHALL be usable on a screen 360 pixels wide without panning sideways.

#### Scenario: Whole path on a phone
- **GIVEN** a screen 360 pixels wide
- **WHEN** a person creates a vault, adds a holding, locks the vault and opens it again
- **THEN** every step succeeds and no screen is wider than the display

### Requirement: Totals in the main currency
Solvent SHALL count every holding converted into the main currency with the rate for the date of its last value, in the net worth, the assets and the debts.

#### Scenario: Holding in another currency
- **GIVEN** a vault in CHF with the holding "Cash" worth 100 USD at the rate 0.9 and the holding "Savings" worth 1000 CHF
- **WHEN** the main screen is shown
- **THEN** it shows a net worth of 1090 in CHF

#### Scenario: Debt in another currency
- **GIVEN** a vault in CHF with the holding "Loan" worth -1000 EUR at the rate 0.95
- **WHEN** the main screen is shown
- **THEN** it shows debts of 950 in CHF

#### Scenario: Exact conversion
- **GIVEN** a vault in CHF with the holdings "A" worth 0.10 USD and "B" worth 0.20 USD, both at the rate 10
- **WHEN** the main screen is shown
- **THEN** the net worth shows 3
