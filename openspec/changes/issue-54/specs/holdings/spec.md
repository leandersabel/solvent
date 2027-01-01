## MODIFIED Requirements

### Requirement: Holdings read like a balance sheet
The list of holdings SHALL show the assets on the left and the debts on the right as two tables, each with its total above it and one line for each holding, with the debts and their values carrying a minus sign. Below the debts a sum SHALL show the assets, the debts and the resulting net worth, with the net worth emphasized. Archived holdings SHALL stay folded away below the sum.

#### Scenario: Assets and debts side by side
- **GIVEN** an open vault in CHF with the holdings "Savings" worth 1000 and "Mortgage" worth -400
- **WHEN** the user opens Holdings on a computer screen
- **THEN** "Savings" stands in a table of assets on the left with the total 1000, and "Mortgage" in a table of debts to the right of it with the total -400 and the value -400

#### Scenario: Sum
- **GIVEN** an open vault in CHF with the holdings "Savings" worth 1000 and "Mortgage" worth -400
- **WHEN** the user opens Holdings
- **THEN** below the debts the sum shows assets 1000, debts -400 and the net worth 600, and the net worth is the largest figure of the sum

#### Scenario: Archived below the sum
- **GIVEN** a vault with the holding "Savings" and the archived holding "Old"
- **WHEN** the user opens Holdings
- **THEN** "Old" is folded away below the sum until the user opens the archived holdings

#### Scenario: One line for each holding
- **GIVEN** an open vault in CHF with the holding "Savings" worth 1000 for today
- **WHEN** the user opens Holdings on a computer screen
- **THEN** the table of assets has the columns Holding, Amount, CHF and Recorded, and "Savings" takes one row of 36 pixels

### Requirement: Value in the main currency
Each holding in the list SHALL show its value in the main currency, converted as in the net worth, and a holding in another unit SHALL also show its value in that unit in its own column of the same row. Each holding SHALL still state the date and the age of its value.

#### Scenario: Holding in the main currency
- **GIVEN** an open vault in CHF with the holding "Savings" worth 1000 for today
- **WHEN** the user opens Holdings
- **THEN** the row of "Savings" shows 1000 and today as its date with its age, and no amount in another unit

#### Scenario: Holding in another unit
- **GIVEN** an open vault in CHF with the holding "Dollars" worth 100 USD at the rate 0.9
- **WHEN** the user opens Holdings
- **THEN** the row of "Dollars" shows 90 and, in the column for the amount, 100 USD

#### Scenario: Debt in another unit
- **GIVEN** an open vault in CHF with the holding "Loan" worth -100 USD at the rate 0.9
- **WHEN** the user opens Holdings
- **THEN** "Loan" stands in the debts with the value -90 and, in the column for the amount, -100 USD

#### Scenario: Totals count the converted values
- **GIVEN** an open vault in CHF with the holdings "Dollars" worth 100 USD at the rate 0.9 and "Savings" worth 1000
- **WHEN** the user opens Holdings
- **THEN** the total of the assets is 1090

## ADDED Requirements

### Requirement: A single holding reads like a table
The screen of a holding SHALL show on one line its title, a way back to Holdings, "Rename", "Archive", "Delete" and "Record values". Below SHALL stand its current worth and where it is filed. Its history SHALL be a table with one row per recorded value, with the date, the age, the value, the rate and the worth in the main currency if the holding has another unit, and the change from the value before.

#### Scenario: Header on one line
- **GIVEN** a screen of 1280 by 900 pixels and a vault with the holding "Savings"
- **WHEN** the user opens "Savings"
- **THEN** the title, the way back to Holdings, "Rename", "Archive", "Delete" and "Record values" stand on one line

#### Scenario: History as a table
- **GIVEN** a vault in CHF with the holding "Savings" worth 1000 a month ago and 1800 today
- **WHEN** the user opens "Savings"
- **THEN** the history is a table with a row for each of the two dates, each with its age and value, and the row of today shows the change +800

#### Scenario: Other unit in the history
- **GIVEN** a vault in CHF with the holding "Dollars" worth 100 USD at the rate 0.9
- **WHEN** the user opens "Dollars"
- **THEN** its row in the history shows 100, the rate 0.9 and the worth 90 in CHF

#### Scenario: First value has no change
- **GIVEN** a vault with the holding "Savings" and one value
- **WHEN** the user opens "Savings"
- **THEN** the change of its only row is empty

### Requirement: Correct and Remove in the row
In the history of a holding, "Correct" and "Remove" SHALL appear in a row when the pointer or the keyboard is on it, and SHALL always be visible on a touch screen.

#### Scenario: Pointer on a row
- **GIVEN** a computer with a mouse and a vault with the holding "Savings" worth 800 and 1000
- **WHEN** the user opens "Savings" and moves the pointer onto a row
- **THEN** "Correct" and "Remove" appear in that row and not in the other

#### Scenario: Keyboard on a row
- **GIVEN** a computer with a mouse and a vault with the holding "Savings" worth 800 and 1000
- **WHEN** the user opens "Savings" and moves to "Correct" of a row with the Tab key
- **THEN** "Correct" and "Remove" of that row are visible

#### Scenario: Touch screen
- **GIVEN** a touch screen 390 pixels wide and a vault with the holding "Savings" worth 800 and 1000
- **WHEN** the user opens "Savings"
- **THEN** every row shows "Correct" and "Remove"
