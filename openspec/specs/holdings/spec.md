# holdings Specification

## Purpose

Holds what a user owns and owes, with the values the user records for each holding over time.

## Requirements

### Requirement: Adding a holding
Solvent SHALL let the user add a holding with a name, a unit, a value in that unit and the date of that value. The unit starts as the main currency and the date as today.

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

### Requirement: Updating all holdings
Solvent SHALL let the user enter values for all active holdings on one date in one pass. The screen SHALL show a table with the assets first, then the debts. Each row SHALL show the name, the date and age of the last value, the last value, an empty field for the new value and the unit. The date for all values SHALL stand above the table and start as today. The rates needed SHALL stand beside the table.

#### Scenario: Several values in one pass
- **GIVEN** an open vault with the holdings "Savings" worth 1000 and "Mortgage" worth -500000
- **WHEN** the user updates all holdings with 1200 for "Savings" and -490000 for "Mortgage"
- **THEN** the list of holdings shows "Savings" with 1200 and "Mortgage" with -490000, both with today as their date, and the net worth shows -488800

#### Scenario: Last values in view
- **GIVEN** an open vault with the holding "Savings" worth 1000 for a date a month ago
- **WHEN** the user starts updating all holdings
- **THEN** the row of "Savings" shows 1000, that date and its age

#### Scenario: Assets before debts
- **GIVEN** an open vault with the holdings "Mortgage" worth -500000 and "Savings" worth 1000, added in that order
- **WHEN** the user starts updating all holdings
- **THEN** the table lists "Savings" before "Mortgage"

#### Scenario: Unit in the row
- **GIVEN** an open vault in CHF with the holding "Brokerage" in USD
- **WHEN** the user starts updating all holdings
- **THEN** the row of "Brokerage" shows the unit USD beside its field

#### Scenario: Not a number
- **WHEN** the user tries to update a holding with the value "abc"
- **THEN** nothing is recorded and Solvent asks for a number

#### Scenario: Saving fails
- **GIVEN** an open vault while the server cannot be reached
- **WHEN** the user updates all holdings
- **THEN** Solvent says it was not saved and the form keeps what the user entered

#### Scenario: Cancel
- **GIVEN** an open vault with the holding "Savings" worth 1000
- **WHEN** the user opens the update from Overview, types 1200 for "Savings" and chooses "Cancel"
- **THEN** Overview opens and the list of holdings still shows "Savings" with 1000

### Requirement: Untouched holdings
Solvent SHALL record a value only for holdings the user gave one for, and MUST NOT count, flag or remind about the others.

#### Scenario: Holding left empty
- **GIVEN** an open vault with the holdings "Savings" worth 1000 and "Mortgage" worth -500000
- **WHEN** the user updates all holdings with 1200 for "Savings" only
- **THEN** "Mortgage" keeps its value and date, and nothing in the list or the update form flags or counts it as missing

### Requirement: Any past date
Solvent SHALL accept values for any past date, including dates before the holding was added.

#### Scenario: Before the holding was added
- **GIVEN** an open vault with the holding "Savings" worth 1000 for today
- **WHEN** the user updates all holdings for a date three years ago with 800 for "Savings"
- **THEN** the history of "Savings" shows 800 for that date and the list of holdings still shows 1000 for today

#### Scenario: Future date
- **WHEN** the user tries to update all holdings for tomorrow
- **THEN** nothing is recorded and Solvent says the date cannot be in the future

### Requirement: Correcting values
Solvent SHALL let the user correct or remove any recorded value, starting from the value exactly as entered.

#### Scenario: Value corrected
- **GIVEN** an open vault with the holding "Savings" and the value "1000.50"
- **WHEN** the user opens the history of "Savings" and starts correcting that value
- **THEN** the field shows "1000.50"
- **AND WHEN** the user changes it to 1100
- **THEN** the history and the list of holdings show 1100

#### Scenario: Value removed
- **GIVEN** an open vault with the holding "Savings" worth 1000 for today and 800 for a date three years ago
- **WHEN** the user removes the value for today
- **THEN** the list of holdings shows "Savings" with 800 and the date three years ago

#### Scenario: Correction kept
- **GIVEN** a corrected value
- **WHEN** the user signs in from another browser
- **THEN** the corrected value is shown

### Requirement: Renaming a holding
Solvent SHALL let the user rename a holding without changing its history.

#### Scenario: Holding renamed
- **GIVEN** an open vault with the holding "Savings" worth 1000
- **WHEN** the user renames it to "Emergency fund"
- **THEN** the list of holdings shows "Emergency fund" with the value 1000 and its date, and no "Savings"

### Requirement: Archiving a holding
Solvent SHALL set an archived holding to zero from the archive date and leave every earlier value unchanged.

#### Scenario: Holding archived
- **GIVEN** an open vault with the holdings "Savings" worth 1000 and "Cash" worth 200
- **WHEN** the user archives "Savings"
- **THEN** the net worth shows 200, "Savings" is no longer in the update form, and the archived holdings show "Savings" with its history

### Requirement: Deleting a holding
Solvent SHALL delete a holding with all its history once the user confirms.

#### Scenario: Deleted after confirming
- **GIVEN** an open vault with the holdings "Savings" worth 1000 and "Cash" worth 200
- **WHEN** the user deletes "Savings" and confirms
- **THEN** "Savings" is gone from the lists and the net worth shows 200, also after signing in again

#### Scenario: Not confirmed
- **WHEN** the user asks to delete "Savings" and does not confirm
- **THEN** "Savings" and its history remain

### Requirement: Units of a holding
Solvent SHALL measure a holding in a currency, a metal or a unit the user names, and show the unit with its value.

#### Scenario: Holding in a currency
- **GIVEN** an open vault with CHF as the main currency
- **WHEN** the user adds the holding "Dollars" in USD with the value 100 and the rate 0.9
- **THEN** the list of holdings shows "Dollars" with 100 and USD

#### Scenario: Holding in a metal
- **WHEN** the user adds the holding "Bars" in silver with the value 50 and the rate 25
- **THEN** the list of holdings shows "Bars" with 50 and silver

#### Scenario: Holding in a named unit
- **WHEN** the user adds the holding "Wine" in the unit "bottles" with the value 12 and the rate 30
- **THEN** the list of holdings shows "Wine" with 12 and "bottles"

#### Scenario: Unit kept
- **GIVEN** a vault with the holding "Dollars" in USD
- **WHEN** the user signs in from another browser
- **THEN** the list of holdings shows "Dollars" in USD

### Requirement: Gold in grams or troy ounces
Solvent SHALL accept gold in grams or in troy ounces, with the rate per gram or per troy ounce as the unit says.

#### Scenario: Gold in grams
- **WHEN** the user adds the holding "Coins" in gold in grams with the value 100 and the rate 70
- **THEN** the list of holdings shows "Coins" with 100 and gold in grams, and the net worth shows 7000

#### Scenario: Gold in troy ounces
- **WHEN** the user adds the holding "Bar" in gold in troy ounces with the value 2 and the rate 2000
- **THEN** the list of holdings shows "Bar" with 2 and gold in troy ounces, and the net worth shows 4000

### Requirement: Proposed rates
When the user records something, Solvent SHALL look up the market rate of the recorded date for every currency and metal in the vault, propose it in a field the user can change, and save the rate the user leaves in it.

#### Scenario: Rates proposed
- **GIVEN** a vault in CHF with holdings in USD and in gold in grams, and market rates for the dates
- **WHEN** the user starts updating all holdings
- **THEN** a rate field for USD and one for gold in grams each show the market rate of the date

#### Scenario: Rate changed
- **GIVEN** a proposed market rate of 0.9 for USD
- **WHEN** the user changes it to 0.85 and records 100 USD
- **THEN** the holding counts 85 in the main currency and the history shows the rate 0.85

#### Scenario: Date changed
- **GIVEN** the form for updating all holdings is open with market rates for today
- **WHEN** the user changes the date to one three years ago
- **THEN** the rate fields show the market rates of that date

#### Scenario: No rate for the main currency or a named unit
- **GIVEN** a vault with holdings in the main currency and in a named unit
- **WHEN** the user starts updating all holdings
- **THEN** no market rate is proposed for either

#### Scenario: Lookup fails
- **GIVEN** a vault with a holding in USD while the rate lookup fails
- **WHEN** the user records 100 USD with the rate 0.9
- **THEN** Solvent says the rates could not be looked up, and the value is recorded with the rate 0.9

### Requirement: Day of a rate
Solvent SHALL show which day a proposed rate is for.

#### Scenario: Rate of an earlier day
- **GIVEN** a market rate for USD that is the rate of the Friday before the Saturday the user records
- **WHEN** the user records for that Saturday
- **THEN** the rate field shows that it is the rate of that Friday

### Requirement: A rate for every date
Solvent SHALL save a value outside the main currency only with a rate for its date, and MUST NOT save a rate that is not a positive number.

#### Scenario: Rate missing
- **WHEN** the user tries to record 100 USD without a rate
- **THEN** nothing is recorded and Solvent asks for a rate

#### Scenario: Rate not a number
- **WHEN** the user tries to record 100 USD with the rate "abc"
- **THEN** nothing is recorded and Solvent asks for a rate

#### Scenario: Rate kept for the date
- **GIVEN** a value of 100 USD recorded for a date with the rate 0.9
- **WHEN** the user records 200 USD for the same date
- **THEN** the rate field starts with 0.9

### Requirement: Changing a recorded date
When the user changes anything on a date that has a recording, Solvent SHALL look up the rates that date is missing, and where the user typed a rate and a market rate exists, SHALL ask whether to use the market rate.

#### Scenario: Rate missing on that date
- **GIVEN** a recorded date with a value in CHF only
- **WHEN** the user adds a holding in USD for that date
- **THEN** the rate field proposes the market rate of that date

#### Scenario: Typed rate differs from the market
- **GIVEN** a value of 100 USD recorded with the rate 0.9 while the market rate is 0.88
- **WHEN** the user corrects that value
- **THEN** the rate field shows 0.9 and Solvent asks whether to use the market rate 0.88
- **AND WHEN** the user does not use it
- **THEN** the rate stays 0.9

#### Scenario: Market rate used
- **GIVEN** a value of 100 USD recorded with the rate 0.9 while the market rate is 0.88
- **WHEN** the user corrects that value and chooses to use the market rate
- **THEN** the history shows the rate 0.88

### Requirement: Nothing changes by itself
A rate published later MUST NOT change a recorded value or rate.

#### Scenario: Market moves
- **GIVEN** a value of 100 USD recorded with the rate 0.9
- **WHEN** the market rate of that date is 0.8 when the user signs in again
- **THEN** the history shows the rate 0.9 and the net worth is unchanged

#### Scenario: Looking is not recording
- **GIVEN** a vault with a holding in USD
- **WHEN** the user signs in and looks at the holdings and their history
- **THEN** no rate lookup is made

### Requirement: Private lookups
A rate lookup MUST NOT reveal how much the user holds or which holding was updated, and SHALL happen only when the user records or changes something.

#### Scenario: Lookup carries only a date
- **GIVEN** a vault with holdings in several units
- **WHEN** the user updates one of them
- **THEN** every lookup Solvent makes carries the date and nothing else

### Requirement: Decimals of rates
Solvent SHALL show rates and prices with their decimals.

#### Scenario: Small rate
- **GIVEN** a value of 100000 JPY recorded with the rate 0.00612
- **WHEN** the user opens the history of that holding
- **THEN** it shows the rate 0.00612

### Requirement: Holdings read like a balance sheet
The list of holdings SHALL show the assets on the left and the debts on the right, each with its total, with the debts and their values carrying a minus sign. Below the debts a sum SHALL show the assets, the debts and the resulting net worth, with the net worth emphasized. Archived holdings SHALL stay folded away below the sum.

#### Scenario: Assets and debts side by side
- **GIVEN** an open vault in CHF with the holdings "Savings" worth 1000 and "Mortgage" worth -400
- **WHEN** the user opens Holdings on a computer screen
- **THEN** "Savings" stands in the assets on the left with the total 1000, and "Mortgage" in the debts to the right of it with the total -400 and the value -400

#### Scenario: Sum
- **GIVEN** an open vault in CHF with the holdings "Savings" worth 1000 and "Mortgage" worth -400
- **WHEN** the user opens Holdings
- **THEN** below the debts the sum shows assets 1000, debts -400 and the net worth 600, and the net worth is the largest figure of the sum

#### Scenario: Archived below the sum
- **GIVEN** a vault with the holding "Savings" and the archived holding "Old"
- **WHEN** the user opens Holdings
- **THEN** "Old" is folded away below the sum until the user opens the archived holdings

### Requirement: Assets grouped by a dimension
The list of holdings SHALL group the assets by a dimension the user chooses, or not at all. The first dimension SHALL be chosen at the start. Each category that contains assets SHALL have a heading with its colour and its total, and assets not filed along that dimension SHALL come last under "Not filed" without being flagged as missing anything. Without dimensions the assets SHALL be one plain list and no choice of grouping SHALL appear.

#### Scenario: Grouped at the start
- **GIVEN** the dimensions "Liquidity" with "Cash" and "Locked", and "Region" with "Home", and the assets "Savings" worth 1000 filed in "Cash" and "Pension" worth 3000 filed in "Locked"
- **WHEN** the user opens Holdings
- **THEN** the grouping is "Liquidity", and the headings "Cash" with 1000 and "Locked" with 3000 each hold their asset

#### Scenario: Another dimension chosen
- **GIVEN** the same vault, with "Savings" also filed in "Home" under "Region"
- **WHEN** the user chooses the grouping "Region"
- **THEN** the heading "Home" holds "Savings" with 1000, "Pension" is under "Not filed", and no heading "Cash" is shown

#### Scenario: No grouping
- **GIVEN** a vault with a dimension and filed assets
- **WHEN** the user chooses no grouping
- **THEN** the assets are one plain list without headings

#### Scenario: Empty categories left out
- **GIVEN** a dimension "Liquidity" with "Cash" and "Locked", and only "Savings" filed in "Cash"
- **WHEN** the user opens Holdings
- **THEN** there is no heading "Locked"

#### Scenario: Not filed last
- **GIVEN** a dimension "Liquidity" with "Cash", the asset "Savings" filed in "Cash" and the asset "Car" not filed
- **WHEN** the user opens Holdings
- **THEN** "Car" stands under the last heading "Not filed" with its total, and nothing flags it as missing anything

#### Scenario: Without dimensions
- **GIVEN** a vault without dimensions and with the asset "Savings"
- **WHEN** the user opens Holdings
- **THEN** the assets are one plain list and no choice of grouping appears

#### Scenario: Category colours
- **GIVEN** a dimension with five categories, each holding an asset
- **WHEN** the user opens Holdings
- **THEN** the headings of the first four categories show #0b3b47, #2b6b7a, #5fa3b0 and #a5d0d8 in the order of the categories, and the fifth shows one of these colours with a pattern that tells it apart from the first

#### Scenario: Not filed colour
- **GIVEN** a dimension with a category and an asset that is not filed
- **WHEN** the user opens Holdings
- **THEN** the heading "Not filed" shows #d9e3e6

### Requirement: Value in the main currency
Each holding in the list SHALL show its value in the main currency, converted as in the net worth, and a holding in another unit SHALL also show its value in that unit below. Each holding SHALL still state the date and the age of its value.

#### Scenario: Holding in the main currency
- **GIVEN** an open vault in CHF with the holding "Savings" worth 1000 for today
- **WHEN** the user opens Holdings
- **THEN** the row of "Savings" shows 1000 and today as its date with its age, and no second value

#### Scenario: Holding in another unit
- **GIVEN** an open vault in CHF with the holding "Dollars" worth 100 USD at the rate 0.9
- **WHEN** the user opens Holdings
- **THEN** the row of "Dollars" shows 90 and below it 100 USD

#### Scenario: Debt in another unit
- **GIVEN** an open vault in CHF with the holding "Loan" worth -100 USD at the rate 0.9
- **WHEN** the user opens Holdings
- **THEN** "Loan" stands in the debts with the value -90 and below it -100 USD

#### Scenario: Totals count the converted values
- **GIVEN** an open vault in CHF with the holdings "Dollars" worth 100 USD at the rate 0.9 and "Savings" worth 1000
- **WHEN** the user opens Holdings
- **THEN** the total of the assets is 1090

### Requirement: Moving between fields
Solvent SHALL let the user move from one field for a new value to the next with the Tab key alone, in the order of the table, without stopping anywhere in between.

#### Scenario: Tab through the fields
- **GIVEN** an open vault with the assets "Savings" and "Gold" and the debt "Mortgage"
- **WHEN** the user starts updating all holdings, puts the cursor in the field of "Savings" and presses Tab twice
- **THEN** the cursor is in the field of "Mortgage" after having been in the field of "Gold"

### Requirement: Resulting net worth
While the user updates all holdings, Solvent SHALL show beside the table the net worth as it will be once the values are saved, and its change from the net worth before. It SHALL follow every entry. An entry SHALL count only once it is a valid number and has the rate it needs. Nothing SHALL be recorded before the user saves. A value for a past date SHALL change the resulting net worth only if the holding has no later value.

#### Scenario: Follows the entries
- **GIVEN** an open vault with the holdings "Savings" worth 1000 and "Mortgage" worth -500000
- **WHEN** the user types 1200 for "Savings"
- **THEN** the resulting net worth shows -498800 and a change of +200
- **AND WHEN** the user types -490000 for "Mortgage"
- **THEN** the resulting net worth shows -488800 and a change of +10200

#### Scenario: Not a number yet
- **GIVEN** an open vault with the holding "Savings" worth 1000
- **WHEN** the user types "12x" for "Savings"
- **THEN** the resulting net worth shows 1000 and a change of 0

#### Scenario: Waiting for a rate
- **GIVEN** a vault in CHF with the holding "Brokerage" in USD worth 100 for a date a month ago at the rate 1, and the rate lookup fails
- **WHEN** the user types 200 for "Brokerage"
- **THEN** the resulting net worth still shows 100
- **AND WHEN** the user enters the rate 0.9
- **THEN** the resulting net worth shows 180

#### Scenario: Rate changed
- **GIVEN** a vault in CHF with the holding "Brokerage" in USD and the proposed rate 0.9
- **WHEN** the user types 100 for "Brokerage" and changes the rate to 0.85
- **THEN** the resulting net worth shows 85

#### Scenario: Nothing recorded before saving
- **GIVEN** an open vault with the holding "Savings" worth 1000
- **WHEN** the user types 1200 for "Savings" and chooses "Cancel"
- **THEN** the net worth on Overview shows 1000

#### Scenario: Past date with a later value
- **GIVEN** an open vault with the holdings "Savings" worth 1000 for today and "Gold" worth 500 for a month ago
- **WHEN** the user updates all holdings for a date three months ago and types 800 for "Savings" and 300 for "Gold"
- **THEN** the resulting net worth shows 1500 and a change of +0

#### Scenario: Past date without a later value
- **GIVEN** an open vault with the holding "Savings" worth 1000 for a date a year ago
- **WHEN** the user updates all holdings for a date a month ago and types 1300
- **THEN** the resulting net worth shows 1300 and a change of +300

#### Scenario: Holdings left empty
- **GIVEN** an open vault with the holdings "Savings" worth 1000 and "Mortgage" worth -500000
- **WHEN** the user types 1200 for "Savings" only
- **THEN** the resulting net worth counts "Mortgage" at -500000 and nothing in the table flags it

#### Scenario: After saving
- **GIVEN** an open vault with the holding "Savings" worth 1000
- **WHEN** the user types 1200 for "Savings" and chooses "Save values"
- **THEN** Overview opens and shows the net worth 1200

### Requirement: Always in reach
On a computer, Solvent SHALL keep the resulting net worth, "Save values" and "Cancel" visible while the user scrolls through a long list of holdings.

#### Scenario: Scrolling a long list
- **GIVEN** an open vault with 40 holdings and a window of 1280 by 720 pixels
- **WHEN** the user scrolls to the last field for a new value
- **THEN** the resulting net worth, "Save values" and "Cancel" are still in view
