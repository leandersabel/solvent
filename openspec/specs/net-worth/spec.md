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

### Requirement: Order of dates
Solvent SHALL let the user choose whether dates are written day-month-year, month-day-year or year-month-day, for display only. Dates SHALL be written year-month-day until the user chooses.

#### Scenario: Default order
- **GIVEN** a vault with a holding whose last value was recorded on 2026-03-07
- **WHEN** the main screen is shown
- **THEN** the date of that value reads 2026-03-07

#### Scenario: Order chosen
- **GIVEN** a vault with a holding whose last value was recorded on 2026-03-07
- **WHEN** the user chooses day-month-year
- **THEN** the date of that value reads 07.03.2026

#### Scenario: Month first
- **GIVEN** a vault with a holding whose last value was recorded on 2026-03-07
- **WHEN** the user chooses month-day-year
- **THEN** the date of that value reads 03/07/2026

#### Scenario: Day of a rate
- **GIVEN** a vault with a holding in USD and the date order day-month-year
- **WHEN** the user updates all holdings for a Saturday and the rate proposed is that of the Friday before, 2026-03-06
- **THEN** the note on the rate names the day as 06.03.2026

### Requirement: Thousands mark
Solvent SHALL let the user choose no thousands mark, an apostrophe, a comma, a point or a space, for display only. Numbers SHALL be written without a mark until the user chooses.

#### Scenario: Default mark
- **GIVEN** a vault with a holding worth 1234567
- **WHEN** the main screen is shown
- **THEN** the net worth reads 1234567

#### Scenario: Mark chosen
- **GIVEN** a vault with a holding worth 1234567 and -1500
- **WHEN** the user chooses the apostrophe
- **THEN** the net worth reads 1'233'067, the assets 1'234'567, the debts 1'500 and the holding 1'234'567

#### Scenario: Typed numbers unchanged
- **GIVEN** a vault where the user chose the comma as the thousands mark
- **WHEN** the user records the value 1234.50 for a holding and opens its history
- **THEN** the value is kept as 1234.50 and the history reads 1,235

### Requirement: Formats are kept
Solvent SHALL keep the chosen formats in the vault, so that they apply on every browser the user signs in on, and SHALL keep the old formats when saving fails.

#### Scenario: Signing in again
- **GIVEN** a vault where the user chose day-month-year and the point as thousands mark
- **WHEN** the user locks the vault and opens it again
- **THEN** dates and numbers are still written in those formats

#### Scenario: Saving fails
- **GIVEN** a vault in which the server refuses to save
- **WHEN** the user chooses another date order
- **THEN** an error is shown and dates are still written in the old order

### Requirement: Age of values
Solvent SHALL state the age of every value it shows, in days, months or years as a person would say it, and SHALL NOT flag a value as too old.

#### Scenario: Recorded today
- **GIVEN** a holding whose last value was recorded today
- **WHEN** the main screen is shown
- **THEN** the value states its age as "today"

#### Scenario: Recorded days ago
- **GIVEN** a holding whose last value was recorded 3 days ago
- **WHEN** the main screen is shown
- **THEN** the value states its age as "3 days ago"

#### Scenario: Recorded long ago
- **GIVEN** a holding whose last value was recorded 14 months ago
- **WHEN** the main screen is shown
- **THEN** the value states its age as "1 year ago" and is not marked in any way as old

#### Scenario: Values in the history
- **GIVEN** a holding with values recorded today and 40 days ago
- **WHEN** the user opens its history
- **THEN** each value states its age
