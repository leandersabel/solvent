## MODIFIED Requirements

### Requirement: Net worth on the main screen
The main screen SHALL show the net worth in the main currency, and its chart SHALL label the total assets and total debts.

#### Scenario: Assets and debts
- **GIVEN** a vault in CHF with the holdings "House" worth 800000 and "Mortgage" worth -500000
- **WHEN** the main screen is shown
- **THEN** it shows a net worth of 300000, and the chart labels assets of 800000 and debts of -500000 in CHF

#### Scenario: Net worth is the largest element
- **GIVEN** an open vault with a holding
- **WHEN** the main screen is shown
- **THEN** no text on it is larger than the net worth

### Requirement: Totals in the main currency
Solvent SHALL count every holding converted into the main currency with the rate for the date of its last value, in the net worth, the assets and the debts.

#### Scenario: Holding in another currency
- **GIVEN** a vault in CHF with the holding "Cash" worth 100 USD at the rate 0.9 and the holding "Savings" worth 1000 CHF
- **WHEN** the main screen is shown
- **THEN** it shows a net worth of 1090 in CHF

#### Scenario: Debt in another currency
- **GIVEN** a vault in CHF with the holding "Loan" worth -1000 EUR at the rate 0.95
- **WHEN** the main screen is shown
- **THEN** the debts read -950 in CHF

#### Scenario: Exact conversion
- **GIVEN** a vault in CHF with the holdings "A" worth 0.10 USD and "B" worth 0.20 USD, both at the rate 10
- **WHEN** the main screen is shown
- **THEN** the net worth shows 3

### Requirement: Thousands mark
Solvent SHALL let the user choose no thousands mark, an apostrophe, a comma, a point or a space, for display only. Numbers SHALL be written without a mark until the user chooses.

#### Scenario: Default mark
- **GIVEN** a vault with a holding worth 1234567
- **WHEN** the main screen is shown
- **THEN** the net worth reads 1234567

#### Scenario: Mark chosen
- **GIVEN** a vault with a holding worth 1234567 and -1500
- **WHEN** the user chooses the apostrophe
- **THEN** the net worth reads 1'233'067, the assets 1'234'567, the debts -1'500 and the holding 1'234'567

#### Scenario: Typed numbers unchanged
- **GIVEN** a vault where the user chose the comma as the thousands mark
- **WHEN** the user records the value 1234.50 for a holding and opens its history
- **THEN** the value is kept as 1234.50 and the history reads 1,235

### Requirement: Chart of net worth
The main screen SHALL chart the assets as one area above a zero line, the debts as one area below it and the net worth as a bold line ending in a dot, over the chosen period. A holding SHALL count as an asset or a debt by the sign of its value on each date. The chart SHALL have a point at the start, at the end and at every date within the period on which the user recorded a value or archived a holding, SHALL mark every recorded date below the chart and SHALL write out some dates, always the first and the last.

#### Scenario: Chart of the default period
- **GIVEN** a vault in CHF with a holding "Savings" worth 1000 since 13 months ago and 1800 since 2 months ago
- **WHEN** the main screen is shown
- **THEN** the chart covers the last 12 months, marks the date 2 months ago and ends at a net worth of 1800

#### Scenario: Chart follows the period
- **GIVEN** a vault with a holding "Savings" worth 500 since 3 years ago and 1800 since 2 months ago
- **WHEN** the user chooses 5 years
- **THEN** the chart starts on the date 3 years ago and marks both dates

#### Scenario: Dates written out
- **GIVEN** a vault with a holding "Savings" with values on five dates within the last 12 months
- **WHEN** the main screen is shown
- **THEN** every recorded date has a mark below the chart and the first and the last date of the period are written out

#### Scenario: Assets above and debts below zero
- **GIVEN** a vault in CHF with the holdings "House" worth 800000 and "Mortgage" worth -500000
- **WHEN** the main screen is shown
- **THEN** the area of the assets lies above the zero line, the area of the debts lies below it, and the net worth line ends between them in a dot

#### Scenario: Holding changes its sign
- **GIVEN** a vault with a holding "Account" worth 200 since 13 months ago and -100 since 2 months ago
- **WHEN** the main screen is shown
- **THEN** the chart draws the holding as an asset up to 2 months ago and as a debt from then on

#### Scenario: Negative net worth
- **GIVEN** a vault with a holding "Loan" worth -300
- **WHEN** the main screen is shown
- **THEN** the net worth line runs below the zero line

#### Scenario: Without debts
- **GIVEN** a vault with a holding "Savings" worth 1000
- **WHEN** the main screen is shown
- **THEN** nothing is drawn below the zero line and the label Debts reads 0

#### Scenario: No values in the period
- **GIVEN** a vault with no holdings
- **WHEN** the main screen is shown
- **THEN** it says there is nothing to chart yet

### Requirement: Chart split by a dimension
Over time SHALL let the user split the chart by any dimension, SHALL show one part for each category and one for holdings not filed, and SHALL label every part by name next to the chart. The main screen SHALL NOT offer a split.

#### Scenario: Split by dimension
- **GIVEN** a dimension "Liquidity" with the categories "Cash" and "Locked", the holding "Wallet" worth 100 filed in "Cash", the holding "Fund" worth 400 filed in "Locked" and the holding "Misc" worth 50 not filed
- **WHEN** the user opens Over time and splits the chart by "Liquidity"
- **THEN** the chart has the parts "Cash" at 100, "Locked" at 400 and "Not filed" at 50, each named next to the chart

#### Scenario: No split
- **GIVEN** a dimension "Liquidity" and a holding worth 100
- **WHEN** the main screen is shown
- **THEN** it offers no split by a dimension

#### Scenario: Part without holdings
- **GIVEN** a dimension "Liquidity" with the categories "Cash" and "Locked", and only holdings filed in "Cash"
- **WHEN** the user opens Over time and splits the chart by "Liquidity"
- **THEN** the chart has the part "Cash" and no part "Locked"

### Requirement: Chart without a mouse
Solvent SHALL let the user step through the points of the chart on Over time with the keyboard, with the date and the figure of each part written out, and Over time SHALL show the numbers of the chart as a table.

#### Scenario: Stepping with the keyboard
- **GIVEN** a chart on Over time with points at the start of the period, 2 months ago and today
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
The chart on Over time SHALL draw its parts in the petrol tints #2b6b7a, #4f95a3, #84c0ca and #c9ebef, and SHALL tell parts apart by more than colour. The chart on the main screen SHALL fill assets with #a5d0d8 at 60 percent, draw debts white with an outline in #5f8d99, the zero line in #0b3b47 and the net worth line in #04222a, 3 pixels wide.

#### Scenario: Parts told apart
- **GIVEN** a chart split into two parts
- **WHEN** the user opens Over time
- **THEN** the lines of the parts use different tints and different dash patterns

#### Scenario: Colours of the main chart
- **GIVEN** a vault with the holdings "House" worth 800000 and "Mortgage" worth -500000
- **WHEN** the main screen is shown
- **THEN** the assets are filled with #a5d0d8 at 60 percent, the debts are white with an outline in #5f8d99, the zero line is #0b3b47 and the net worth line is #04222a and 3 pixels wide

## ADDED Requirements

### Requirement: Labels of the chart
The chart on the main screen SHALL write Assets, Net worth and Debts next to its right end with their current figures, the net worth in bold. Labels MUST NOT overlap, even when their figures are close together or equal.

#### Scenario: Labels with figures
- **GIVEN** a vault in CHF with the holdings "House" worth 800000 and "Mortgage" worth -500000
- **WHEN** the main screen is shown
- **THEN** the chart shows Assets 800000, Net worth 300000 and Debts -500000 next to its right end, and the net worth is bold

#### Scenario: Labels with equal figures
- **GIVEN** a vault with a holding "Savings" worth 1000 and no debts
- **WHEN** the main screen is shown
- **THEN** Assets and Net worth both read 1000 and no two labels overlap

### Requirement: Debts carry a minus
Solvent SHALL write the total of the debts with a minus sign wherever it appears.

#### Scenario: Debts with a minus
- **GIVEN** a vault in CHF with a holding "Mortgage" worth -500000
- **WHEN** the main screen is shown
- **THEN** the debts read -500000

### Requirement: Chart leads to Over time
The chart on the main screen SHALL lead to Over time, by mouse and by keyboard.

#### Scenario: Open Over time by mouse
- **GIVEN** a vault with a holding
- **WHEN** the user clicks the chart on the main screen
- **THEN** Over time is shown

#### Scenario: Open Over time by keyboard
- **GIVEN** a vault with a holding
- **WHEN** the user focuses the chart on the main screen and presses Enter
- **THEN** Over time is shown
