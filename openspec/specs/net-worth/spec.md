# net-worth Specification

## Purpose

Shows what everything in a vault adds up to in the main currency.

## Requirements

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
- **THEN** the debts read -950 in CHF

#### Scenario: Exact conversion
- **GIVEN** a vault in CHF with the holdings "A" worth 0.10 USD and "B" worth 0.20 USD, both at the rate 10
- **WHEN** the main screen is shown
- **THEN** the net worth shows 3

### Requirement: Order of dates
Solvent SHALL let the user choose how dates are written from five formats, each shown in Settings as an example date: 31.12.2026, 31/12/2026, 12/31/2026, 2026-12-31 and 31 Dec 2026, for display and typing only. Dates SHALL be written 2026-12-31 until the user chooses. Every date field SHALL show and accept dates in the chosen format.

#### Scenario: Default order
- **GIVEN** a vault with a holding whose last value was recorded on 2026-03-07
- **WHEN** the main screen is shown
- **THEN** the date of that value reads 2026-03-07

#### Scenario: Order chosen
- **GIVEN** a vault with a holding whose last value was recorded on 2026-03-07
- **WHEN** the user chooses 07.03.2026 in Settings
- **THEN** the date of that value reads 07.03.2026

#### Scenario: Month first
- **GIVEN** a vault with a holding whose last value was recorded on 2026-03-07
- **WHEN** the user chooses 03/07/2026 in Settings
- **THEN** the date of that value reads 03/07/2026

#### Scenario: Slashes with day first
- **GIVEN** a vault with a holding whose last value was recorded on 2026-03-07
- **WHEN** the user chooses 07/03/2026 in Settings
- **THEN** the date of that value reads 07/03/2026

#### Scenario: Month as a word
- **GIVEN** a vault with a holding whose last value was recorded on 2026-03-07
- **WHEN** the user chooses 07 Mar 2026 in Settings
- **THEN** the date of that value reads 07 Mar 2026

#### Scenario: Formats shown as examples
- **GIVEN** an open vault
- **WHEN** the user opens the date formats in Settings
- **THEN** the five choices read as example dates and none is described with words such as "Day-month-year"

#### Scenario: Day of a rate
- **GIVEN** a vault with a holding in USD and the date format 31.12.2026
- **WHEN** the user records values for a Saturday and the rate proposed is that of the Friday before, 2026-03-06
- **THEN** the note on the rate names the day as 06.03.2026

#### Scenario: Date field shows the format
- **GIVEN** a vault with the date format 12/31/2026 and a browser in German
- **WHEN** the user opens the form to add a holding
- **THEN** the date field shows today in the form 12/31/2026

#### Scenario: Date field in the update
- **GIVEN** a vault with the date format 31.12.2026
- **WHEN** the user starts a new recording
- **THEN** the date field shows today as 31.12.2026

#### Scenario: Date field in the custom range
- **GIVEN** a vault with the date format 31 Dec 2026
- **WHEN** the user chooses a custom range
- **THEN** the start and end fields show their dates in the form 31 Dec 2026

#### Scenario: Typing without leading zeros
- **GIVEN** a vault with the date format 31.12.2026
- **WHEN** the user types 7.3.2026 into a date field
- **THEN** the date 2026-03-07 is used and the field reads 07.03.2026

#### Scenario: Typing a month as a number
- **GIVEN** a vault with the date format 31 Dec 2026
- **WHEN** the user types 7 3 2026 into a date field
- **THEN** the date 2026-03-07 is used and the field reads 07 Mar 2026

#### Scenario: Date that cannot be read
- **GIVEN** a vault with the date format 31.12.2026
- **WHEN** the user types 2026-03-07 into the date field for adding a holding and saves
- **THEN** a message shows the expected format 31.12.2026 and no value is recorded

#### Scenario: Picking from the calendar
- **GIVEN** a vault with the date format 31.12.2026
- **WHEN** the user opens the calendar of a date field and picks the 7th of the shown month
- **THEN** the field shows that day in the form 31.12.2026

#### Scenario: Calendar starts on Monday
- **GIVEN** an open calendar of a date field
- **WHEN** it is shown
- **THEN** its first weekday column is Monday

#### Scenario: No days after today
- **GIVEN** an open calendar of a date field
- **WHEN** the user looks at the days after today
- **THEN** they cannot be picked

#### Scenario: Keyboard only
- **GIVEN** a date field
- **WHEN** the user types a date and moves on with the keyboard alone, or opens the calendar and picks a day with the keyboard alone
- **THEN** the date is used

#### Scenario: Phone width
- **GIVEN** a screen at phone width
- **WHEN** the user types or picks a date
- **THEN** the field and the calendar fit the screen and the date is used

#### Scenario: Stored as year-month-day
- **GIVEN** a vault with the date format 12/31/2026
- **WHEN** the user records a value on 12/31/2026 and exports a backup
- **THEN** the backup lists the date as 2026-12-31

#### Scenario: Old vault keeps its format
- **GIVEN** a backup from a vault that used day-month-year
- **WHEN** the user restores it
- **THEN** dates are written as 31.12.2026

#### Scenario: Old month-first vault keeps its format
- **GIVEN** a backup from a vault that used month-day-year
- **WHEN** the user restores it
- **THEN** dates are written as 12/31/2026

#### Scenario: Old year-first vault keeps its format
- **GIVEN** a backup from a vault that used year-month-day
- **WHEN** the user restores it
- **THEN** dates are written as 2026-12-31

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

### Requirement: Formats are kept
Solvent SHALL keep the chosen formats in the vault, so that they apply on every browser the user signs in on, and SHALL keep the old formats when saving fails.

#### Scenario: Signing in again
- **GIVEN** a vault where the user chose 31.12.2026 and the point as thousands mark
- **WHEN** the user locks the vault and opens it again
- **THEN** dates and numbers are still written in those formats

#### Scenario: Saving fails
- **GIVEN** a vault in which the server refuses to save
- **WHEN** the user chooses another date format
- **THEN** an error is shown and dates are still written in the old format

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
- **GIVEN** a vault with the date format 31.12.2026
- **WHEN** the main screen is shown
- **THEN** the period is written with its start and end date in that format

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
The main screen and Over time SHALL show the change of the net worth over the chosen period, as the net worth at its end minus the net worth at its start. They SHALL compute the change from the net worth figures as shown, in whole units. They SHALL also show the change in percent of the net worth at the start of the period, over the whole period, with one decimal. They SHALL show no percentage when the net worth at the start is zero or negative.

#### Scenario: Fall in net worth
- **GIVEN** a vault in CHF with a holding "Savings" worth 1000 since 13 months ago and 400 since today
- **WHEN** the main screen is shown
- **THEN** the change reads -600 CHF

#### Scenario: Change from the figures as shown
- **GIVEN** a vault with a holding worth 0.40 since 13 months ago and 0.60 since today
- **WHEN** the main screen is shown
- **THEN** the net worth at the start shows as 0, the net worth now shows as 1 and the change reads +1

#### Scenario: Change in percent
- **GIVEN** a vault in CHF with a holding "Savings" worth 1000 since 13 months ago and 1031 since today
- **WHEN** the main screen is shown
- **THEN** the change reads +31 CHF (+3.1%)

#### Scenario: Fall in percent
- **GIVEN** a vault in CHF with a holding "Savings" worth 1000 since 13 months ago and 400 since today
- **WHEN** the main screen is shown
- **THEN** the change reads -600 CHF (-60.0%)

#### Scenario: Percent over the whole period
- **GIVEN** a vault in CHF with a holding "Savings" worth 500 since 3 years ago and 1000 since today
- **WHEN** the user chooses 5 years
- **THEN** the change reads +500 CHF (+100.0%)

#### Scenario: Percent on Over time
- **GIVEN** a vault in CHF with a holding "Savings" worth 1000 since 13 months ago and 1031 since today
- **WHEN** the user opens Over time
- **THEN** the change reads +31 CHF (+3.1%)

#### Scenario: No percent from zero
- **GIVEN** a vault in CHF with a holding "Savings" worth 0 since 13 months ago and 500 since today
- **WHEN** the main screen is shown
- **THEN** the change reads +500 CHF with no percentage

#### Scenario: No percent from a negative start
- **GIVEN** a vault in CHF with a holding "Loan" worth -1000 since 13 months ago and -400 since today
- **WHEN** the main screen is shown
- **THEN** the change reads +600 CHF with no percentage

#### Scenario: Recordings keep the amount only
- **GIVEN** a vault in CHF with a holding "Savings" worth 1000 since 13 months ago and 1200 since today
- **WHEN** the user opens the recording of today
- **THEN** the change of the recording reads +200 with no percentage

### Requirement: Chart of net worth
The main screen SHALL chart the assets as one area above a zero line, the debts as one area below it and the net worth as a bold line ending in a dot, over the chosen period. A holding SHALL count as an asset or a debt by the sign of its value on each date. The chart SHALL have a point at the start, at the end and on every recorded or archiving date, SHALL mark every recorded date below the chart and SHALL write out the first and the last date.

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

#### Scenario: Assets that start after the debts
- **GIVEN** a vault in CHF with a holding "Mortgage" worth -300000 since 7 months ago and a holding "Checking" worth 12500.50 since today
- **WHEN** the main screen is shown with the period 12 months
- **THEN** the area of the assets above the zero line has a visible width and the area of the debts lies below it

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
Over time SHALL let the user split the assets of the chart by any dimension, SHALL show one band above zero for each category that has assets, counting only its assets, and one last band for assets not filed, and SHALL label every band by name next to the chart. The first dimension SHALL be chosen when Over time opens, and the user SHALL be able to choose another or none. Without dimensions, no choice SHALL appear. The main screen SHALL NOT offer a split.

#### Scenario: Split by dimension
- **GIVEN** a dimension "Liquidity" with the categories "Cash" and "Locked", the holding "Wallet" worth 100 filed in "Cash", the holding "Fund" worth 400 filed in "Locked" and the holding "Misc" worth 50 not filed
- **WHEN** the user opens Over time and splits the chart by "Liquidity"
- **THEN** the chart has the bands "Cash" at 100, "Locked" at 400 and "Not filed" at 50, each named next to the chart

#### Scenario: No split
- **GIVEN** a dimension "Liquidity" and a holding worth 100
- **WHEN** the main screen is shown
- **THEN** it offers no split by a dimension

#### Scenario: Part without holdings
- **GIVEN** a dimension "Liquidity" with the categories "Cash" and "Locked", and only holdings filed in "Cash"
- **WHEN** the user opens Over time and splits the chart by "Liquidity"
- **THEN** the chart has the band "Cash" and no band "Locked"

#### Scenario: First dimension chosen at the start
- **GIVEN** dimensions "Liquidity" and "Region" and a holding worth 100
- **WHEN** the user opens Over time
- **THEN** the chart is split by "Liquidity"

#### Scenario: Choose none
- **GIVEN** a dimension "Liquidity" with the category "Cash" and a holding "Wallet" worth 100 filed in "Cash"
- **WHEN** the user opens Over time and chooses no split
- **THEN** the chart has one band for all assets and no band "Cash"

#### Scenario: No dimensions on Over time
- **GIVEN** a vault without dimensions and a holding worth 100
- **WHEN** the user opens Over time
- **THEN** it offers no split by a dimension

### Requirement: Chart without a mouse
Solvent SHALL let the user step through the points of the chart on Over time with the keyboard, with the date and the figure of every band and the net worth written out, and Over time SHALL show the numbers of the chart as a table, folded away until the user opens it, with a column for each band and the net worth.

#### Scenario: Stepping with the keyboard
- **GIVEN** a chart on Over time with points at the start of the period, 2 months ago and today
- **WHEN** the user focuses the chart and presses the right arrow key
- **THEN** the date and the net worth of the next point are written out

#### Scenario: Numbers as a table
- **GIVEN** a vault in CHF with a holding "Savings" worth 1000 since 13 months ago and 1800 since 2 months ago
- **WHEN** the user opens Over time and opens the table
- **THEN** it has a row for the start of the period, one for the date 2 months ago and one for the end, each with the date and the net worth as shown

#### Scenario: Table of a split chart
- **GIVEN** a chart split by a dimension with the categories "Cash" and "Locked"
- **WHEN** the user opens Over time and opens the table
- **THEN** it has a column for each band and one for the net worth

#### Scenario: Table folded away
- **GIVEN** a vault with a holding "Savings" worth 1000
- **WHEN** the user opens Over time
- **THEN** the table is not visible until the user opens it

### Requirement: Colours of the chart
The chart on Over time SHALL fill each asset band with its category colour from Holdings, separate bands by thin white lines, fill debt bands with #f3f8f9 outlined in #5f8d99, and draw the net worth line in #04222a, 3 pixels wide, with a white edge. It SHALL tell bands apart by more than colour. The chart on the main screen SHALL fill assets with #a5d0d8 at 60 percent, draw debts white outlined in #5f8d99, the zero line in #0b3b47 and the net worth line in #04222a, 3 pixels wide.

#### Scenario: Parts told apart
- **GIVEN** a chart split into two bands
- **WHEN** the user opens Over time
- **THEN** every band is named next to the chart, so that colour is not the only sign

#### Scenario: Colours of the main chart
- **GIVEN** a vault with the holdings "House" worth 800000 and "Mortgage" worth -500000
- **WHEN** the main screen is shown
- **THEN** the assets are filled with #a5d0d8 at 60 percent, the debts are white with an outline in #5f8d99, the zero line is #0b3b47 and the net worth line is #04222a and 3 pixels wide

#### Scenario: Colours of Over time
- **GIVEN** a dimension "Liquidity" with the category "Cash", a holding "Wallet" worth 100 filed in "Cash" and a holding "Mortgage" worth -500
- **WHEN** the user opens Over time and splits the chart by "Liquidity"
- **THEN** the band "Cash" has the colour of "Cash" on Holdings, the band "Mortgage" is filled with #f3f8f9 and outlined in #5f8d99, and the net worth line is #04222a and 3 pixels wide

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

### Requirement: Assets and debts on Over time
The chart on Over time SHALL stack the assets as bands above a zero line, the debts as bands below it, and draw the net worth as a bold line. Without a split, all assets SHALL form one band. Each debt SHALL be one band under its own name, the largest next to the zero line; with more than three debts, the two largest keep their own bands and the rest SHALL be combined as "Other debts". Points SHALL lie at the start, the end and every recorded or archiving date.

#### Scenario: Debts below zero by name
- **GIVEN** a vault in CHF with the holdings "House" worth 800000, "Mortgage" worth -500000 and "Car loan" worth -28000
- **WHEN** the user opens Over time
- **THEN** the chart has one band above the zero line and the bands "Mortgage" and "Car loan" below it, "Mortgage" next to the zero line

#### Scenario: Debts are not subtracted from assets
- **GIVEN** a dimension "Liquidity" with the category "Property", the holding "House" worth 800000 filed in "Property" and the holding "Mortgage" worth -500000 filed in "Property"
- **WHEN** the user opens Over time and splits the chart by "Liquidity"
- **THEN** the band "Property" reads 800000, the band "Mortgage" reads -500000 and the net worth reads 300000

#### Scenario: Many debts combined
- **GIVEN** a vault with the debts "Mortgage" worth -500000, "Car loan" worth -28000, "Card" worth -3000 and "Loan from a friend" worth -1000
- **WHEN** the user opens Over time
- **THEN** the chart has the debt bands "Mortgage", "Car loan" and "Other debts" and the band "Other debts" reads -4000, so that at most three debt bands appear

#### Scenario: Three debts stay apart
- **GIVEN** a vault with the debts "Mortgage", "Car loan" and "Card"
- **WHEN** the user opens Over time
- **THEN** the chart has the debt bands "Mortgage", "Car loan" and "Card" and no band "Other debts"

#### Scenario: Net worth line across the bands
- **GIVEN** a vault in CHF with the holdings "House" worth 800000 and "Mortgage" worth -500000
- **WHEN** the user opens Over time
- **THEN** the net worth line ends at 300000, between the band of the assets and the band of the debts

#### Scenario: Without debts on Over time
- **GIVEN** a vault with a holding "Savings" worth 1000
- **WHEN** the user opens Over time
- **THEN** no band lies below the zero line

### Requirement: Net worth only
Over time SHALL let the user switch to a chart that shows only the net worth line, on a scale that fits its values, so that small changes become visible, and SHALL label the scale. The chart of assets and debts SHALL be the one shown first.

#### Scenario: Switch to net worth only
- **GIVEN** a vault with the holdings "House" worth 800000 and "Mortgage" worth -500000
- **WHEN** the user opens Over time and chooses "Net worth only"
- **THEN** the chart shows the net worth line and no band

#### Scenario: Scale fits the values
- **GIVEN** a vault with a holding "Savings" worth 100000 since 13 months ago and 100500 today
- **WHEN** the user opens Over time and chooses "Net worth only"
- **THEN** the scale runs from about 100000 to about 100500 instead of from zero, and its figures are written out

#### Scenario: Assets and debts shown first
- **GIVEN** a vault with a holding "Savings" worth 1000
- **WHEN** the user opens Over time
- **THEN** the chart of assets and debts is shown

### Requirement: Labels of the chart on Over time
The chart on Over time SHALL write every band and the net worth by name with their current figures next to its right end, debts with a minus sign and the net worth in bold. Labels MUST NOT overlap, even when their figures are close together or equal.

#### Scenario: Labels with figures on Over time
- **GIVEN** a vault in CHF with the holdings "House" worth 800000, "Mortgage" worth -500000 and "Car loan" worth -28000
- **WHEN** the user opens Over time
- **THEN** next to the right end the chart shows the labels of the asset band at 800000, "Mortgage" at -500000, "Car loan" at -28000 and "Net worth" at 272000, the net worth in bold

#### Scenario: Labels do not overlap
- **GIVEN** a dimension "Liquidity" with the categories "Cash" and "Locked", holdings "Wallet" worth 100 in "Cash" and "Fund" worth 101 in "Locked", and a holding "Card" worth -1
- **WHEN** the user opens Over time and splits the chart by "Liquidity"
- **THEN** no two labels overlap

### Requirement: Reading a date
Pointing at a date on the chart on Over time with the mouse, or stepping to it with the keyboard, SHALL show that date with the figure of every band and the net worth.

#### Scenario: Pointing at a date
- **GIVEN** a vault in CHF with a holding "Savings" worth 1000 since 13 months ago and 1800 since 2 months ago
- **WHEN** the user opens Over time and points at the date 2 months ago
- **THEN** that date is shown with the figure of the asset band, 1800, and the net worth, 1800
