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

#### Scenario: Date and age of a holding on a phone
- **GIVEN** a screen 390 pixels wide and a vault with the holding "Checking" that has a value
- **WHEN** the main screen is shown
- **THEN** the date and the age of the holding's value do not overlap each other, the name or the value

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

### Requirement: Choice of period
The main screen and Over time SHALL let the user choose the period as the last 12 months, the last 5 years, everything or a custom range with a start and an end date. The period SHALL be the last 12 months until the user chooses another, and SHALL state the dates it covers.

#### Scenario: Default period
- **GIVEN** a vault in CHF with a holding "Savings" worth 1000 since 13 months ago and 1800 since today
- **WHEN** the main screen is shown
- **THEN** the period is the last 12 months and the change reads +800 CHF

#### Scenario: Longer period
- **GIVEN** a vault in CHF with a holding "Savings" worth 500 since 3 years ago, 1000 since 13 months ago and 1800 since today
- **WHEN** the user chooses 5 years
- **THEN** the change reads +1300 CHF

#### Scenario: Everything
- **GIVEN** a vault in CHF with a holding "Savings" worth 500 since 7 years ago and 1800 since today
- **WHEN** the user chooses everything
- **THEN** the change reads +1300 CHF and the period starts on the day of the first value

#### Scenario: Custom range
- **GIVEN** a vault in CHF with a holding "Savings" worth 500 since 3 years ago, 1000 since 2 years ago and 1800 since today
- **WHEN** the user chooses a custom range from 30 months ago to 6 months ago
- **THEN** the change reads +500 CHF and the net worth still shows 1800

#### Scenario: Dates of the period
- **GIVEN** a vault with the date order day-month-year
- **WHEN** the main screen is shown
- **THEN** the period is written with its start and end date in that order

### Requirement: Net worth on a date
Solvent SHALL count the net worth at a date from each holding's latest value on or before that date, converted as in the totals, and SHALL count an archived holding as zero from the day it was archived. A period that starts before the first recorded value SHALL start at that value.

#### Scenario: Start before the first value
- **GIVEN** a vault in CHF with a holding "Savings" worth 1000 since 3 months ago and 1500 since today
- **WHEN** the main screen is shown
- **THEN** the change reads +500 CHF and the period starts on the day of the first value

#### Scenario: Holding in another currency
- **GIVEN** a vault in CHF with a holding "Cash" worth 100 USD at the rate 0.9 since 13 months ago and 100 USD at the rate 1 since today
- **WHEN** the main screen is shown
- **THEN** the change reads +10 CHF

#### Scenario: Archived holding
- **GIVEN** a vault in CHF with the holdings "Savings" worth 1000 since 13 months ago and "Old" worth 300 since 13 months ago, archived 6 months ago
- **WHEN** the main screen is shown
- **THEN** the change reads -300 CHF

### Requirement: Change over a period
The main screen SHALL show the change of the net worth over the chosen period, as the net worth at its end minus the net worth at its start. It SHALL compute the change from the net worth figures as shown, in whole units.

#### Scenario: Fall in net worth
- **GIVEN** a vault in CHF with a holding "Savings" worth 1000 since 13 months ago and 400 since today
- **WHEN** the main screen is shown
- **THEN** the change reads -600 CHF

#### Scenario: Change from the figures as shown
- **GIVEN** a vault with a holding worth 0.40 since 13 months ago and 0.60 since today
- **WHEN** the main screen is shown
- **THEN** the net worth at the start shows as 0, the net worth now shows as 1 and the change reads +1

### Requirement: Chart of net worth
The main screen SHALL chart the net worth over the chosen period, with a point at the start, at the end and at every date within the period on which the user recorded a value or archived a holding, and SHALL mark those dates.

#### Scenario: Chart of the default period
- **GIVEN** a vault in CHF with a holding "Savings" worth 1000 since 13 months ago and 1800 since 2 months ago
- **WHEN** the main screen is shown
- **THEN** the chart covers the last 12 months, marks the date 2 months ago and ends at a net worth of 1800

#### Scenario: Chart follows the period
- **GIVEN** a vault with a holding "Savings" worth 500 since 3 years ago and 1800 since 2 months ago
- **WHEN** the user chooses 5 years
- **THEN** the chart starts on the date 3 years ago and marks both dates

#### Scenario: No values in the period
- **GIVEN** a vault with no holdings
- **WHEN** the main screen is shown
- **THEN** it says there is nothing to chart yet

### Requirement: Chart split by a dimension
Over time SHALL let the user split the chart by any dimension, SHALL show one part for each category and one for holdings not filed, and SHALL label every part by name next to the chart.

#### Scenario: Split by dimension
- **GIVEN** a dimension "Liquidity" with the categories "Cash" and "Locked", the holding "Wallet" worth 100 filed in "Cash", the holding "Fund" worth 400 filed in "Locked" and the holding "Misc" worth 50 not filed
- **WHEN** the user opens Over time and splits the chart by "Liquidity"
- **THEN** the chart has the parts "Cash" at 100, "Locked" at 400 and "Not filed" at 50, each named next to the chart

#### Scenario: No split
- **GIVEN** a dimension "Liquidity" and a holding worth 100
- **WHEN** the main screen is shown
- **THEN** the chart is not split and shows one part, the net worth

#### Scenario: Part without holdings
- **GIVEN** a dimension "Liquidity" with the categories "Cash" and "Locked", and only holdings filed in "Cash"
- **WHEN** the user opens Over time and splits the chart by "Liquidity"
- **THEN** the chart has the part "Cash" and no part "Locked"

### Requirement: Chart without a mouse
Solvent SHALL let the user step through the points of the chart with the keyboard, with the date and the figure of each part written out, and Over time SHALL show the numbers of the chart as a table.

#### Scenario: Stepping with the keyboard
- **GIVEN** a chart with points at the start of the period, 2 months ago and today
- **WHEN** the user focuses the chart and presses the right arrow key
- **THEN** the date and the net worth of the next point are written out

#### Scenario: Numbers as a table
- **GIVEN** a vault in CHF with a holding "Savings" worth 1000 since 13 months ago and 1800 since 2 months ago
- **WHEN** the user opens Over time
- **THEN** it has a row for the start of the period, one for the date 2 months ago and one for the end, each with the date and the net worth as shown

#### Scenario: Table of a split chart
- **GIVEN** a chart split by a dimension with the categories "Cash" and "Locked"
- **WHEN** the user opens Over time
- **THEN** it has a column for each part

### Requirement: Colours of the chart
The chart SHALL draw its parts in the petrol tints #2b6b7a, #4f95a3, #84c0ca and #c9ebef, and SHALL tell parts apart by more than colour.

#### Scenario: Parts told apart
- **GIVEN** a chart split into two parts
- **WHEN** the main screen is shown
- **THEN** the lines of the parts use different tints and different dash patterns
