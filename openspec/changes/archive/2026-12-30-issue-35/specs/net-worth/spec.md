## ADDED Requirements

### Requirement: Assets and debts on Over time
The chart on Over time SHALL stack the assets as bands above a zero line and the debts as bands below it, and SHALL draw the net worth as a bold line, over the chosen period. Without a split, all assets SHALL form one band. A holding SHALL count as an asset or a debt by the sign of its value in the main currency on each date. Each debt SHALL be one band under its own name, the largest next to the zero line. With more than three debts, the three largest SHALL keep their own bands and the others SHALL be combined as "Other debts". The chart SHALL have a point at the start, at the end and on every recorded or archiving date, SHALL mark every recorded date below the chart and SHALL write out the first and the last date.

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

## MODIFIED Requirements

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
The chart on Over time SHALL fill each asset band with the colour of its category as on Holdings, separate the bands by thin white lines, fill debt bands with #f3f8f9 and an outline in #5f8d99, and draw the net worth line in #04222a, 3 pixels wide, with a white edge. It SHALL tell bands apart by more than colour. The chart on the main screen SHALL fill assets with #a5d0d8 at 60 percent, draw debts white with an outline in #5f8d99, the zero line in #0b3b47 and the net worth line in #04222a, 3 pixels wide.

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
