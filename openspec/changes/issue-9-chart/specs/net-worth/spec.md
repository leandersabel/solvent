## ADDED Requirements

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
The main screen SHALL let the user split the chart by any dimension, SHALL show one part for each category and one for holdings not filed, and SHALL label every part by name next to the chart.

#### Scenario: Split by dimension
- **GIVEN** a dimension "Liquidity" with the categories "Cash" and "Locked", the holding "Wallet" worth 100 filed in "Cash", the holding "Fund" worth 400 filed in "Locked" and the holding "Misc" worth 50 not filed
- **WHEN** the user splits the chart by "Liquidity"
- **THEN** the chart has the parts "Cash" at 100, "Locked" at 400 and "Not filed" at 50, each named next to the chart

#### Scenario: No split
- **GIVEN** a dimension "Liquidity" and a holding worth 100
- **WHEN** the main screen is shown
- **THEN** the chart is not split and shows one part, the net worth

#### Scenario: Part without holdings
- **GIVEN** a dimension "Liquidity" with the categories "Cash" and "Locked", and only holdings filed in "Cash"
- **WHEN** the user splits the chart by "Liquidity"
- **THEN** the chart has the part "Cash" and no part "Locked"

### Requirement: Chart without a mouse
Solvent SHALL let the user step through the points of the chart with the keyboard, with the date and the figure of each part written out, and SHALL offer the numbers of the chart as a table.

#### Scenario: Stepping with the keyboard
- **GIVEN** a chart with points at the start of the period, 2 months ago and today
- **WHEN** the user focuses the chart and presses the right arrow key
- **THEN** the date and the net worth of the next point are written out

#### Scenario: Numbers as a table
- **GIVEN** a vault in CHF with a holding "Savings" worth 1000 since 13 months ago and 1800 since 2 months ago
- **WHEN** the user opens the table of the chart
- **THEN** it has a row for the start of the period, one for the date 2 months ago and one for the end, each with the date and the net worth as shown

#### Scenario: Table of a split chart
- **GIVEN** a chart split by a dimension with the categories "Cash" and "Locked"
- **WHEN** the user opens the table of the chart
- **THEN** it has a column for each part

### Requirement: Colours of the chart
The chart SHALL draw its parts in the petrol tints #2b6b7a, #4f95a3, #84c0ca and #c9ebef, and SHALL tell parts apart by more than colour.

#### Scenario: Parts told apart
- **GIVEN** a chart split into two parts
- **WHEN** the main screen is shown
- **THEN** the lines of the parts use different tints and different dash patterns
