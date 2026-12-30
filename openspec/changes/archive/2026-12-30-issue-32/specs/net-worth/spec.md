# Spec Delta

## MODIFIED Requirements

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
