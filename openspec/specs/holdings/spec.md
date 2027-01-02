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

### Requirement: Recording values
Solvent SHALL let the user record values for all active holdings on one date in one pass, as a recording. The form SHALL show a table with the assets first, then the debts. Each row SHALL show the name, the unit, the field for the value and, where the holding has an earlier value than the date of the recording, the date and age of that value. The form SHALL name its recording in its title, and the rates needed SHALL stand beside the table.

#### Scenario: Several values in one pass
- **GIVEN** an open vault with the holdings "Savings" worth 1000 and "Mortgage" worth -500000
- **WHEN** the user records values with 1200 for "Savings" and -490000 for "Mortgage"
- **THEN** the list of holdings shows "Savings" with 1200 and "Mortgage" with -490000, both with today as their date, and the net worth shows -488800

#### Scenario: Last values in view
- **GIVEN** an open vault with the holding "Savings" worth 1000 for a date a month ago
- **WHEN** the user starts a new recording
- **THEN** the field of "Savings" shows 1000 in gray and the row shows that date and its age

#### Scenario: Assets before debts
- **GIVEN** an open vault with the holdings "Mortgage" worth -500000 and "Savings" worth 1000, added in that order
- **WHEN** the user starts a new recording
- **THEN** the table lists "Savings" before "Mortgage"

#### Scenario: Unit in the row
- **GIVEN** an open vault in CHF with the holding "Brokerage" in USD
- **WHEN** the user starts a new recording
- **THEN** the row of "Brokerage" shows the unit USD beside its field

#### Scenario: Not a number
- **WHEN** the user tries to record the value "abc" for a holding
- **THEN** nothing is recorded and Solvent asks for a number

#### Scenario: Saving fails
- **GIVEN** an open vault while the server cannot be reached
- **WHEN** the user records values
- **THEN** Solvent says it was not saved and the form keeps what the user entered

#### Scenario: Cancel
- **GIVEN** an open vault with the holding "Savings" worth 1000
- **WHEN** the user opens a new recording from Overview, types 1200 for "Savings", chooses "Cancel" and chooses "Discard"
- **THEN** Overview opens and the list of holdings still shows "Savings" with 1000

### Requirement: Untouched holdings
Solvent SHALL record a value only for holdings the user gave one for or confirmed as unchanged, and MUST NOT count, flag or remind about the others. A holding the user skipped SHALL keep its last value and its age.

#### Scenario: Holding left empty
- **GIVEN** an open vault with the holdings "Savings" worth 1000 and "Mortgage" worth -500000
- **WHEN** the user records values with 1200 for "Savings" only
- **THEN** "Mortgage" keeps its value and date, and nothing in the list or the recording flags or counts it as missing

### Requirement: Any past date
Solvent SHALL accept values for any past date, including dates before the holding was added.

#### Scenario: Before the holding was added
- **GIVEN** an open vault with the holding "Savings" worth 1000 for today
- **WHEN** the user records values for a date three years ago with 800 for "Savings"
- **THEN** the history of "Savings" shows 800 for that date and the list of holdings still shows 1000 for today

#### Scenario: Future date
- **WHEN** the user tries to record values for tomorrow
- **THEN** nothing is recorded and Solvent says the date cannot be in the future

### Requirement: Correcting values
Solvent SHALL let the user correct or remove any recorded value, starting from the value exactly as entered. Removing SHALL ask first and SHALL be offered only while correcting.

#### Scenario: Value corrected
- **GIVEN** an open vault with the holding "Savings" and the value "1000.50"
- **WHEN** the user opens the history of "Savings" and starts correcting that value
- **THEN** the field shows "1000.50"
- **AND WHEN** the user changes it to 1100
- **THEN** the history and the list of holdings show 1100

#### Scenario: Value removed
- **GIVEN** an open vault with the holding "Savings" worth 1000 for today and 800 for a date three years ago
- **WHEN** the user starts correcting the value for today, chooses "Remove" and confirms
- **THEN** the list of holdings shows "Savings" with 800 and the date three years ago

#### Scenario: Removal not confirmed
- **GIVEN** an open vault with the holding "Savings" worth 1000 for today and 800 for a date three years ago
- **WHEN** the user starts correcting the value for today, chooses "Remove" and cancels
- **THEN** the list of holdings shows "Savings" with 1000 and today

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
- **THEN** the net worth shows 200, "Savings" is no longer in a new recording, and the archived holdings show "Savings" with its history

### Requirement: Deleting a holding
Solvent SHALL delete a holding with all its history once the user confirms. The question SHALL name the holding and how many values it has.

#### Scenario: Deleted after confirming
- **GIVEN** an open vault with the holdings "Savings" worth 1000 and "Cash" worth 200
- **WHEN** the user deletes "Savings" and confirms
- **THEN** "Savings" is gone from the lists and the net worth shows 200, also after signing in again

#### Scenario: Not confirmed
- **WHEN** the user asks to delete "Savings" and does not confirm
- **THEN** "Savings" and its history remain

#### Scenario: Question names what is lost
- **GIVEN** an open vault with the holding "Savings" worth 800 for a date a month ago and 1000 for today
- **WHEN** the user asks to delete "Savings"
- **THEN** Solvent asks whether to delete "Savings" with its 2 values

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

### Requirement: Metals in grams or troy ounces
Solvent SHALL accept gold, silver, platinum and palladium each in grams or in troy ounces, offered as separate units, with the rate per gram or per troy ounce as the unit says. Solvent SHALL propose the market rate per gram or per troy ounce as the unit says.

#### Scenario: Gold in grams
- **WHEN** the user adds the holding "Coins" in gold in grams with the value 100 and the rate 70
- **THEN** the list of holdings shows "Coins" with 100 and gold in grams, and the net worth shows 7000

#### Scenario: Gold in troy ounces
- **WHEN** the user adds the holding "Bar" in gold in troy ounces with the value 2 and the rate 2000
- **THEN** the list of holdings shows "Bar" with 2 and gold in troy ounces, and the net worth shows 4000

#### Scenario: Silver in grams
- **WHEN** the user adds the holding "Bar" in silver in grams with the value 100 and the rate 0.8
- **THEN** the list of holdings shows "Bar" with 100 and silver in grams, and the net worth shows 80

#### Scenario: Platinum and palladium in grams
- **WHEN** the user adds the holding "Platinum bar" in platinum in grams with the value 10 and the rate 30, and the holding "Palladium bar" in palladium in grams with the value 10 and the rate 35
- **THEN** the list of holdings shows both in grams, and the net worth shows 650

#### Scenario: Market rate per gram
- **GIVEN** a vault in CHF, and a market rate for silver of 30 CHF per troy ounce
- **WHEN** the user starts adding a holding in silver in grams
- **THEN** the rate field shows the market rate per gram, about 0.96, and for silver in troy ounces it shows 30

#### Scenario: Existing holding keeps its unit
- **GIVEN** a vault with a holding in silver in troy ounces
- **WHEN** the user signs in again
- **THEN** the list of holdings shows that holding in troy ounces

### Requirement: Proposed rates
When the user records something, Solvent SHALL look up the market rate of the recorded date for every currency and metal in the vault, propose it in a field the user can change, and save the rate the user leaves in it. Solvent SHALL propose rates for gold, silver, platinum and palladium for every date its source has them. For a date with no market rate, Solvent SHALL say that no market rate exists for that date, and MUST NOT say that the lookup failed.

#### Scenario: Rates proposed
- **GIVEN** a vault in CHF with holdings in USD and in gold in grams, and market rates for the dates
- **WHEN** the user starts a new recording
- **THEN** a rate field for USD and one for gold in grams each show the market rate of the date

#### Scenario: Rate changed
- **GIVEN** a proposed market rate of 0.9 for USD
- **WHEN** the user changes it to 0.85 and records 100 USD
- **THEN** the holding counts 85 in the main currency and the history shows the rate 0.85

#### Scenario: Date changed
- **GIVEN** the form of a new recording is open with market rates for today
- **WHEN** the user changes the date to one three years ago
- **THEN** the rate fields show the market rates of that date

#### Scenario: No rate for the main currency or a named unit
- **GIVEN** a vault with holdings in the main currency and in a named unit
- **WHEN** the user starts a new recording
- **THEN** no market rate is proposed for either

#### Scenario: Lookup fails
- **GIVEN** a vault with a holding in USD while the rate lookup fails
- **WHEN** the user records 100 USD with the rate 0.9
- **THEN** Solvent says the rates could not be looked up, and the value is recorded with the rate 0.9

#### Scenario: Metal before March 2024
- **GIVEN** a vault in CHF with a holding in gold in grams, and market rates for a date before 2 March 2024 that include gold
- **WHEN** the user starts a new recording for that date
- **THEN** the rate field for gold in grams shows the market rate of that date

#### Scenario: No market rate for the date
- **GIVEN** a vault in CHF with a holding in gold in grams, and no market rate for a date in 1980
- **WHEN** the user starts a new recording for that date
- **THEN** Solvent says that no market rate exists for that date, does not say the lookup failed, and the rate field stays empty

### Requirement: Last price of a named unit
For a unit the user named, Solvent SHALL fill the rate field with the latest price set before the date of the recording and show the day it was last changed. The user SHALL be able to type another price. Without an earlier price, the field SHALL stay empty and Solvent SHALL ask for one. Solvent SHALL save only prices of units the user records a value in. For a currency or metal without a market rate, it SHALL show the last rate beside the empty field, not fill it in.

#### Scenario: Price carried into a new recording
- **GIVEN** a holding of 12 bottles of wine recorded with the price 30 on an earlier date
- **WHEN** the user starts a new recording
- **THEN** the rate field for bottles shows 30 and the date that price was set
- **AND WHEN** the user records 12 bottles without changing it
- **THEN** the history shows the price 30 for the new date

#### Scenario: Price typed instead
- **GIVEN** a holding of 12 bottles of wine recorded with the price 30 on an earlier date
- **WHEN** the user starts a new recording and records 12 bottles with the price 35
- **THEN** the history shows the price 35 for the new date

#### Scenario: Day the price was last changed
- **GIVEN** a price of 30 for bottles set 14 months ago and recorded again with 30 in each recording since
- **WHEN** the user starts a new recording
- **THEN** the rate field shows 30 and the day 14 months ago

#### Scenario: Never a later price
- **GIVEN** bottles with the price 30 on 1 March and the price 40 on 1 June
- **WHEN** the user starts a new recording for 15 April
- **THEN** the rate field shows 30

#### Scenario: No earlier price
- **GIVEN** a holding in bottles whose first value is recorded on 1 March
- **WHEN** the user starts a new recording for 1 February
- **THEN** the rate field for bottles is empty and recording bottles without a price asks for one

#### Scenario: Existing recording lacks the price
- **GIVEN** a recording with a value in CHF only and an earlier price of 30 for bottles
- **WHEN** the user adds a holding in bottles to that recording
- **THEN** the rate field for bottles shows 30

#### Scenario: Adding a holding in that unit
- **GIVEN** an earlier price of 30 for bottles
- **WHEN** the user adds a new holding in the unit "bottles"
- **THEN** the rate field shows 30 and the day it was set

#### Scenario: Net worth counts the filled-in price
- **GIVEN** an earlier price of 30 for bottles
- **WHEN** the user starts a new recording and types 12 for bottles
- **THEN** the resulting net worth counts 360 for them

#### Scenario: Only units with a value are saved
- **GIVEN** an earlier price of 30 for bottles and a holding in bottles
- **WHEN** the user starts a new recording and records only a value in CHF
- **THEN** no price for bottles is saved for that date

#### Scenario: Last rate as reference
- **GIVEN** a holding in USD recorded with the rate 0.9 on an earlier date, while the rate lookup fails
- **WHEN** the user starts a new recording
- **THEN** the rate field for USD is empty and beside it stand the rate 0.9 and the day it was set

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

### Requirement: Rate shared by holdings
Holdings in the same unit SHALL share one rate per date. While the user changes the rate of a date that already has one, when correcting a value and when adding a holding, Solvent SHALL say beside the rate field which other holdings, archived ones included, have a value on that date in that unit and change with it. The line SHALL disappear when the rate equals the recorded one again, and SHALL NOT appear when no other holding changes. Solvent MUST NOT ask for a confirmation.

#### Scenario: Other holdings named when correcting
- **GIVEN** the holdings "Savings USD" and "Broker" in USD, both with a value and the rate 0.9 on a date
- **WHEN** the user starts correcting the value of "Savings USD" for that date and changes the rate to 0.85
- **THEN** a line beside the rate field says that "Broker" changes on that date
- **AND WHEN** the user changes the rate back to 0.9
- **THEN** the line is gone

#### Scenario: Other holdings named when adding
- **GIVEN** the holding "Savings USD" in USD with the rate 0.9 on a date
- **WHEN** the user adds the holding "Broker" in USD for that date and changes the rate to 0.85
- **THEN** a line beside the rate field says that "Savings USD" changes on that date

#### Scenario: Archived holding named
- **GIVEN** an archived holding "Old USD" and the holding "Savings USD" in USD with the rate 0.9 on a date
- **WHEN** the user starts correcting the value of "Savings USD" for that date and changes the rate to 0.85
- **THEN** the line beside the rate field names "Old USD"

#### Scenario: No other holding
- **GIVEN** a single holding in USD with the rate 0.9 on a date
- **WHEN** the user starts correcting its value for that date and changes the rate to 0.85
- **THEN** no line about other holdings appears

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

### Requirement: Assets grouped by a dimension
The list of holdings SHALL group the assets by a dimension the user chooses, or not at all, starting with the first. Each category that contains assets SHALL have a heading with its colour, its total and its share of all assets in percent, without decimals. Assets not filed SHALL come last under "Not filed" without being flagged as missing anything. Without dimensions the assets SHALL be one plain list with no choice of grouping.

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
- **THEN** the assets are one plain list without headings and without shares

#### Scenario: Share of the assets
- **GIVEN** the same vault as in "Grouped at the start"
- **WHEN** the user opens Holdings
- **THEN** the heading "Cash" shows 25% and the heading "Locked" shows 75%, and the holdings under them show no share

#### Scenario: Share ignores debts
- **GIVEN** the same vault with the debt "Loan" worth -2000
- **WHEN** the user opens Holdings
- **THEN** the heading "Cash" still shows 25% and the heading "Locked" 75%

#### Scenario: Not filed has a share
- **GIVEN** a dimension "Liquidity" with "Cash", the asset "Savings" worth 1000 filed in "Cash" and the asset "Car" worth 3000 not filed
- **WHEN** the user opens Holdings
- **THEN** the heading "Cash" shows 25% and the heading "Not filed" shows 75%

#### Scenario: Share without decimals
- **GIVEN** a dimension "Liquidity" with "Cash" and "Locked", and the assets "Savings" worth 1 filed in "Cash" and "Pension" worth 2 filed in "Locked"
- **WHEN** the user opens Holdings
- **THEN** the heading "Cash" shows 33% and the heading "Locked" shows 67%

#### Scenario: Share below one percent
- **GIVEN** a dimension "Liquidity" with "Cash" and "Locked", and the assets "Savings" worth 1 filed in "Cash" and "Pension" worth 1000 filed in "Locked"
- **WHEN** the user opens Holdings
- **THEN** the heading "Cash" shows "<1%"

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

### Requirement: Moving between fields
Solvent SHALL let the user move from one field for a value to the next with the Tab key alone, in the order of the table, without stopping anywhere in between, also where a row has the button "Unchanged".

#### Scenario: Tab through the fields
- **GIVEN** an open vault with the assets "Savings" and "Gold" and the debt "Mortgage", each with a value from an earlier date
- **WHEN** the user starts a new recording, puts the cursor in the field of "Savings" and presses Tab twice
- **THEN** the cursor is in the field of "Mortgage" after having been in the field of "Gold"

### Requirement: Resulting net worth
While a recording is open, Solvent SHALL show in a bar at the bottom of the screen the net worth on its date as it will be once saved, and its change from the recording before, or no change when none lies before. The net worth SHALL NOT break onto a second line. It SHALL follow every entry. An entry SHALL count only once it is a valid number and has the rate it needs. Nothing SHALL be recorded before the user saves.

#### Scenario: Follows the entries
- **GIVEN** an open vault with the holdings "Savings" worth 1000 and "Mortgage" worth -500000 for a date a month ago
- **WHEN** the user starts a new recording and types 1200 for "Savings"
- **THEN** the resulting net worth shows -498800 and a change of +200
- **AND WHEN** the user types -490000 for "Mortgage"
- **THEN** the resulting net worth shows -488800 and a change of +10200

#### Scenario: Not a number yet
- **GIVEN** an open vault with the holding "Savings" worth 1000 for a date a month ago
- **WHEN** the user starts a new recording and types "12x" for "Savings"
- **THEN** the resulting net worth shows 1000 and a change of 0

#### Scenario: Waiting for a rate
- **GIVEN** a vault in CHF with the holding "Brokerage" in USD worth 100 for a date a month ago at the rate 1, and the rate lookup fails
- **WHEN** the user starts a new recording and types 200 for "Brokerage"
- **THEN** the resulting net worth still shows 100
- **AND WHEN** the user enters the rate 0.9
- **THEN** the resulting net worth shows 180

#### Scenario: Rate changed
- **GIVEN** a vault in CHF with the holding "Brokerage" in USD and the proposed rate 0.9
- **WHEN** the user types 100 for "Brokerage" and changes the rate to 0.85
- **THEN** the resulting net worth shows 85

#### Scenario: Nothing recorded before saving
- **GIVEN** an open vault with the holding "Savings" worth 1000
- **WHEN** the user types 1200 for "Savings", chooses "Cancel" and chooses "Discard"
- **THEN** the net worth on Overview shows 1000

#### Scenario: Past date with a later value
- **GIVEN** an open vault with the holdings "Savings" worth 1000 for today and "Gold" worth 500 for a month ago
- **WHEN** the user records values for a date three months ago and types 800 for "Savings" and 300 for "Gold"
- **THEN** the resulting net worth shows 1100 and no change

#### Scenario: Past date without a later value
- **GIVEN** an open vault with the holding "Savings" worth 1000 for a date a year ago
- **WHEN** the user records values for a date a month ago and types 1300
- **THEN** the resulting net worth shows 1300 and a change of +300

#### Scenario: Holdings left empty
- **GIVEN** an open vault with the holdings "Savings" worth 1000 and "Mortgage" worth -500000 for a date a month ago
- **WHEN** the user starts a new recording and types 1200 for "Savings" only
- **THEN** the resulting net worth counts "Mortgage" at -500000 and nothing in the table flags it

#### Scenario: After saving
- **GIVEN** an open vault with the holding "Savings" worth 1000
- **WHEN** the user types 1200 for "Savings" in a new recording and chooses "Save"
- **THEN** Overview opens and shows the net worth 1200

#### Scenario: Net worth on one line
- **GIVEN** a screen of 1280 by 900 pixels and a vault with a holding "Savings" worth 1234567
- **WHEN** the user opens a new recording
- **THEN** the words "Net worth with these values", the figure and the change stand on one line in the bar, with "Cancel" and "Save" right of them

### Requirement: Always in reach
Solvent SHALL keep the resulting net worth, "Save" and "Cancel" visible at the bottom of the screen while the user scrolls through a long list of holdings, on a computer and on a phone.

#### Scenario: Scrolling a long list
- **GIVEN** an open vault with 40 holdings and a window of 1280 by 720 pixels
- **WHEN** the user opens a new recording and scrolls to the last field for a value
- **THEN** the resulting net worth, "Save" and "Cancel" are still in view

### Requirement: Recordings
Solvent SHALL treat all values recorded for one date, with their rates, as one recording, including a holding added with its own date. Recordings SHALL stand in a list left of the form, newest first, with "New recording" on top. Each entry SHALL show the date, the net worth on that date and the change from the recording before, and the open one SHALL be marked by more than colour. On a phone the list SHALL be folded away above the form.

#### Scenario: Existing values are recordings
- **GIVEN** a vault with the holding "Savings" worth 1000 for a date a month ago and worth 1200 today, and the holding "Cash" added today with 300
- **WHEN** the user opens a new recording
- **THEN** the list shows the recording of today before the one of a month ago, and below "New recording"

#### Scenario: Entry of the list
- **GIVEN** a vault with the holding "Savings" worth 1000 for a date a month ago and worth 1200 today
- **WHEN** the user opens a recording
- **THEN** the entry of today shows today's date, the net worth 1200 and the change +200, and the entry of a month ago shows 1000 and no change

#### Scenario: Open recording marked
- **GIVEN** a vault with recordings for today and for a date a month ago
- **WHEN** the user opens the recording of a month ago
- **THEN** its entry is marked as open in a way other than colour, and no other entry is

#### Scenario: List folded on a phone
- **GIVEN** a screen 390 pixels wide and a vault with two recordings
- **WHEN** the user opens a recording
- **THEN** the list is folded away above the form until the user opens it

### Requirement: Opening a recording
Solvent SHALL open any recording from the list with its values filled in exactly as entered, and its rates as recorded. The title SHALL say that it is an existing recording and name its date.

#### Scenario: Recorded values filled in
- **GIVEN** a vault with the holding "Savings" and the value "1000.50" recorded for a date a month ago
- **WHEN** the user opens the recording of that date from the list
- **THEN** the title names that date as an existing recording and the field of "Savings" holds "1000.50"

#### Scenario: Recorded rate shown
- **GIVEN** a vault in CHF with 100 USD recorded for a date with the rate 0.9
- **WHEN** the user opens the recording of that date
- **THEN** the rate field for USD shows 0.9

#### Scenario: Looking makes no lookup
- **GIVEN** a vault with a recording that holds a value in USD
- **WHEN** the user opens that recording and changes nothing
- **THEN** no rate lookup is made
- **AND WHEN** the user changes a value
- **THEN** the lookup for the date of the recording is made

#### Scenario: Title of a new recording
- **GIVEN** an open vault with a holding
- **WHEN** the user chooses "Record values" on a day without a recording
- **THEN** the title says that it is a new recording and names today's date

### Requirement: Record values
Solvent SHALL offer "Record values" on Overview and Holdings. It SHALL open a new recording for today, or the recording of today if there is one.

#### Scenario: New recording for today
- **GIVEN** a vault whose holdings have no value for today
- **WHEN** the user chooses "Record values"
- **THEN** a new recording for today is open

#### Scenario: Recording of today
- **GIVEN** a vault with the holding "Savings" and the value 1200 recorded for today
- **WHEN** the user chooses "Record values"
- **THEN** the recording of today is open and the field of "Savings" holds 1200

### Requirement: Last values as a start
A new recording SHALL start from the last values. For each holding without a value on the date of the recording, the field SHALL show in gray the latest value before that date, and the row SHALL name the date of that value, so that gray is not the only sign that the value is not part of the recording. A holding without an earlier value SHALL have an empty field. Typing SHALL replace the gray value.

#### Scenario: Gray last value
- **GIVEN** a vault with the holding "Savings" worth 1000 for a date a month ago
- **WHEN** the user starts a new recording for today
- **THEN** the field of "Savings" shows 1000 in gray and the row names the date a month ago

#### Scenario: Typing replaces gray
- **GIVEN** a new recording whose field of "Savings" shows 1000 in gray
- **WHEN** the user types 1200
- **THEN** the field holds 1200 and the gray value is gone

#### Scenario: Latest value before the date
- **GIVEN** a vault with the holding "Savings" worth 800 for three years ago, 900 for two years ago and 1000 for today
- **WHEN** the user changes the date of a new recording to one year ago
- **THEN** the field of "Savings" shows 900 in gray

#### Scenario: No earlier value
- **GIVEN** a vault with the holding "Savings" whose first value is from a month ago
- **WHEN** the user changes the date of a new recording to three years ago
- **THEN** the field of "Savings" is empty

#### Scenario: Gray values are not recorded
- **GIVEN** a vault with the holding "Savings" worth 1000 for a date a month ago and "Cash" worth 200
- **WHEN** the user records values with 1200 for "Savings" only
- **THEN** the history of "Cash" shows no value for today

### Requirement: Confirming a gray value
Solvent SHALL let the user record a gray value unchanged for the date of the recording with the button "Unchanged" in its row, or by pressing Enter in its field. Pressing Enter SHALL then move to the next field. Moving with the Tab key MUST NOT stop at the buttons. Once confirmed, the value SHALL stand in the field as entered and the row SHALL no longer offer "Unchanged".

#### Scenario: Unchanged by button
- **GIVEN** a vault with the holding "Savings" worth 1000 for a date a month ago
- **WHEN** the user starts a new recording, chooses "Unchanged" in the row of "Savings" and saves
- **THEN** the history of "Savings" shows 1000 for today and for a month ago

#### Scenario: Unchanged by keyboard
- **GIVEN** a vault with the holdings "Savings" worth 1000 and "Gold" worth 500 for a date a month ago
- **WHEN** the user starts a new recording, puts the cursor in the field of "Savings" and presses Enter
- **THEN** the field of "Savings" holds 1000, the row no longer offers "Unchanged", and the cursor is in the field of "Gold"

### Requirement: Clearing a value
Solvent SHALL remove a recorded value from its recording when the user empties its field and saves. Until then the value SHALL remain.

#### Scenario: Value cleared
- **GIVEN** a vault with the holding "Savings" worth 800 for a date a month ago and 1000 for today
- **WHEN** the user opens the recording of today, empties the field of "Savings" and saves
- **THEN** the list of holdings shows "Savings" with 800 and the date a month ago, and the recording of today is gone from the list

#### Scenario: Not removed before saving
- **GIVEN** a vault with the holding "Savings" worth 1000 for today
- **WHEN** the user opens the recording of today, empties the field of "Savings" and chooses "Cancel" and "Discard"
- **THEN** the list of holdings still shows "Savings" with 1000

### Requirement: Archived holdings in recordings
An archived holding SHALL appear in a recording only when the recording holds a value for it.

#### Scenario: Archived holding with a value
- **GIVEN** a vault with the holding "Old" worth 500 for a date a month ago, archived today
- **WHEN** the user opens the recording of that date and then starts a new recording
- **THEN** "Old" is in the first and not in the second

### Requirement: Recording on a date that has one
A new recording on a date that already has a recording SHALL keep what the user typed and SHALL say so in a note, with the recorded value beside each typed value that differs. Saving SHALL keep every recorded value the user did not change.

#### Scenario: Note and recorded values
- **GIVEN** a vault with the holdings "Savings" and "Cash", with "Savings" recorded as 1000 for a date a month ago
- **WHEN** the user starts a new recording, types 1500 for "Savings" and changes the date to that date
- **THEN** a note says that this date has a recording, the field of "Savings" still holds 1500 and shows the recorded value 1000 beside it

#### Scenario: Only differing values show
- **GIVEN** the same vault with "Savings" and "Cash" both recorded for that date, with "Cash" 200
- **WHEN** the user has typed 1500 for "Savings" and 200 for "Cash" and changes the date to that date
- **THEN** the recorded value is shown beside "Savings" only

#### Scenario: Recorded values survive
- **GIVEN** a vault with "Savings" recorded as 1000 and "Cash" as 200 for a date a month ago
- **WHEN** the user starts a new recording, types 1500 for "Savings" only, changes the date to that date and saves
- **THEN** the history shows 1500 for "Savings" and 200 for "Cash" on that date

### Requirement: Calendar marks recordings
The calendar of the date of a recording SHALL mark the days that have a recording by more than colour. Picking a marked day while the user makes a new recording and has typed nothing SHALL open the recording of that day.

#### Scenario: Marked days
- **GIVEN** a vault with a recording for a date a month ago
- **WHEN** the user opens the calendar of a new recording and goes to that month
- **THEN** that day is marked as having a recording, in a way other than colour, and the days around it are not

#### Scenario: Picking a marked day
- **GIVEN** a vault with a recording for a date a month ago
- **WHEN** the user opens a new recording, opens the calendar and picks that day
- **THEN** the recording of that day is open with its values

### Requirement: Changing the date of a recording
Solvent SHALL let the user move a whole existing recording to another date with "Change date", with the values and the rates the user typed moving along. Market rates SHALL be proposed again for the new date. A date that already has a recording MUST be refused with a message, and a date in the future too.

#### Scenario: Recording moved
- **GIVEN** a vault with the holding "Savings" worth 1000 recorded for yesterday
- **WHEN** the user opens that recording, chooses "Change date" and moves it to three days ago
- **THEN** the history of "Savings" shows 1000 for three days ago and no value for yesterday

#### Scenario: Typed rate moves along
- **GIVEN** a vault in CHF with 100 USD recorded for yesterday with the rate 0.9 while the market rate is 0.88
- **WHEN** the user moves that recording to three days ago
- **THEN** the history of that holding shows the rate 0.9 for three days ago

#### Scenario: Market rate proposed again
- **GIVEN** a vault in CHF with 100 USD recorded for yesterday with the market rate 0.88 while the market rate three days ago is 0.86
- **WHEN** the user moves that recording to three days ago
- **THEN** the history of that holding shows the rate 0.86 for three days ago

#### Scenario: Date taken
- **GIVEN** a vault with recordings for yesterday and for three days ago
- **WHEN** the user tries to move the recording of yesterday to three days ago
- **THEN** nothing moves and Solvent says that this date already has a recording

### Requirement: Saving a recording
After saving, a new recording SHALL lead to Overview with the new net worth, and an existing one SHALL stay open.

#### Scenario: New recording saved
- **GIVEN** a vault with the holding "Savings" worth 1000
- **WHEN** the user types 1200 in a new recording and saves
- **THEN** Overview opens with the net worth 1200

#### Scenario: Existing recording saved
- **GIVEN** a vault with the holding "Savings" worth 1000 for today
- **WHEN** the user opens the recording of today, changes 1000 to 1100 and saves
- **THEN** the recording of today stays open with 1100 and the list shows its net worth 1100

### Requirement: Unsaved changes
Before the user opens another recording, "New recording" or another screen, or chooses "Cancel", Solvent SHALL ask whether to save or discard unsaved changes. A recording without changes SHALL be left without asking.

#### Scenario: Asked before opening another
- **GIVEN** a vault with recordings for today and for a date a month ago
- **WHEN** the user changes a value in the recording of today and opens the one of a month ago
- **THEN** Solvent asks whether to save or discard
- **AND WHEN** the user chooses "Discard"
- **THEN** the recording of a month ago is open and the recording of today is unchanged

#### Scenario: Saved from the question
- **GIVEN** a vault with a recording of today with "Savings" worth 1000
- **WHEN** the user changes it to 1100, opens Holdings and chooses "Save"
- **THEN** Holdings opens and shows "Savings" with 1100

#### Scenario: No question without changes
- **GIVEN** a vault with recordings for today and for a date a month ago
- **WHEN** the user opens the recording of today and then the one of a month ago
- **THEN** Solvent does not ask anything

### Requirement: Deleting a recording
Solvent SHALL delete all values and rates of a recording's date once the user confirms with "Delete recording", and MUST keep the holdings. The question SHALL name the date and how many values the recording holds.

#### Scenario: Recording deleted
- **GIVEN** a vault with the holding "Savings" worth 800 for a date a month ago and 1000 for today
- **WHEN** the user opens the recording of today, chooses "Delete recording" and confirms
- **THEN** the list shows no recording of today, and the list of holdings shows "Savings" with 800

#### Scenario: Not confirmed
- **GIVEN** a vault with the holding "Savings" worth 1000 for today
- **WHEN** the user chooses "Delete recording" for today and does not confirm
- **THEN** the recording of today and its value remain

#### Scenario: Holdings stay
- **GIVEN** a vault with the holding "Savings" whose only value is recorded for today
- **WHEN** the user deletes the recording of today
- **THEN** the list of holdings still shows "Savings"

#### Scenario: Question names what is lost
- **GIVEN** a vault with the holdings "Savings" and "Cash" each worth 1000 for today
- **WHEN** the user opens the recording of today and chooses "Delete recording"
- **THEN** Solvent asks whether to delete the recording of today with its 2 values

### Requirement: Vaults stay as they are
Vaults and backups made before recordings SHALL keep working without a conversion.

#### Scenario: Older vault
- **GIVEN** a backup made before recordings, with values on two dates
- **WHEN** the user restores it
- **THEN** the list of recordings shows both dates with their net worth

### Requirement: A single holding reads like a table
The screen of a holding SHALL show on one line its title, a way back to Holdings, "Rename", "Archive" and "Record values". Below SHALL stand its current worth and where it is filed. Its history SHALL be a table with one row per recorded value, with the date, the age, the value, the rate and the worth in the main currency if the holding has another unit, and the change from the value before. "Delete" SHALL stand at the end of the screen, below the history.

#### Scenario: Header on one line
- **GIVEN** a screen of 1280 by 900 pixels and a vault with the holding "Savings"
- **WHEN** the user opens "Savings"
- **THEN** the title, the way back to Holdings, "Rename", "Archive" and "Record values" stand on one line, and "Delete" is not on that line

#### Scenario: Delete at the end
- **GIVEN** a screen of 1280 by 900 pixels and a vault with the holding "Savings" worth 800 and 1000
- **WHEN** the user opens "Savings"
- **THEN** "Delete" stands below the history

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

### Requirement: Correct in the row
In the history of a holding, a row SHALL offer only "Correct", which SHALL appear in the row when the pointer or the keyboard is on it and SHALL always be visible on a touch screen. While a value is corrected, its row SHALL offer "Save correction" and "Cancel", with "Remove" set apart from them.

#### Scenario: Pointer on a row
- **GIVEN** a computer with a mouse and a vault with the holding "Savings" worth 800 and 1000
- **WHEN** the user opens "Savings" and moves the pointer onto a row
- **THEN** "Correct" appears in that row and not in the other, and no row offers "Remove"

#### Scenario: Keyboard on a row
- **GIVEN** a computer with a mouse and a vault with the holding "Savings" worth 800 and 1000
- **WHEN** the user opens "Savings" and moves to "Correct" of a row with the Tab key
- **THEN** "Correct" of that row is visible

#### Scenario: Touch screen
- **GIVEN** a touch screen 390 pixels wide and a vault with the holding "Savings" worth 800 and 1000
- **WHEN** the user opens "Savings"
- **THEN** every row shows "Correct" and no row shows "Remove"

#### Scenario: Remove apart while correcting
- **GIVEN** a vault with the holding "Savings" worth 800 and 1000
- **WHEN** the user starts correcting a value
- **THEN** its row offers "Save correction", "Cancel" and "Remove", and "Remove" is at least 24 pixels away from "Save correction" and from "Cancel"

#### Scenario: Correction cancelled
- **GIVEN** a vault with the holding "Savings" worth 800 and 1000
- **WHEN** the user starts correcting the value 1000, changes it to 1100 and chooses "Cancel"
- **THEN** the history shows 1000 and the row offers "Correct" again

### Requirement: Decimals of amounts
Solvent SHALL show an amount of a metal or of a named unit with the decimals the user typed, on Holdings, on the screen of a holding, in its history and in the recording form, including the last value in gray. Amounts in a currency SHALL stay in whole units. The decimal mark SHALL be a point, or a comma when the user chose the point as the thousands mark.

#### Scenario: Amount of a metal
- **GIVEN** a holding of 0.4 troy ounces of gold
- **WHEN** the user opens Holdings and then the history of that holding
- **THEN** both show the amount 0.4

#### Scenario: Amount of a named unit
- **GIVEN** a holding of 12.5 bottles of wine
- **WHEN** the user opens Holdings
- **THEN** it shows the amount 12.5

#### Scenario: Last value in gray
- **GIVEN** a holding of 0.4 troy ounces of gold
- **WHEN** the user opens the recording form
- **THEN** the last value 0.4 stands in gray in the field of that holding

#### Scenario: Amount in a currency
- **GIVEN** a holding of 100.50 USD
- **WHEN** the user opens Holdings
- **THEN** it shows the amount 101

#### Scenario: Point as thousands mark
- **GIVEN** a vault where the user chose the point as the thousands mark and a holding of 1234.5 bottles of wine
- **WHEN** the user opens Holdings
- **THEN** it shows the amount 1.234,5

### Requirement: Undoing the archiving of a holding
On the screen of an archived holding, Solvent SHALL offer "Undo archive" where "Archive" stands otherwise. Undoing SHALL make the holding active again with its whole history, counted as if it had never been archived, so its latest value applies again from its own date on, also for the time it was archived. Neither archiving nor undoing it SHALL ask for a confirmation.

#### Scenario: Archive undone
- **GIVEN** an open vault with the holdings "Savings" worth 1000 and "Cash" worth 200, and "Savings" archived
- **WHEN** the user opens "Savings" and chooses "Undo archive"
- **THEN** the net worth shows 1200, "Savings" is in the list of holdings and in a new recording, no longer among the archived holdings, and its history is unchanged

#### Scenario: Undo stands where Archive stood
- **GIVEN** an open vault with the archived holding "Old"
- **WHEN** the user opens "Old"
- **THEN** the screen shows "Undo archive" and no "Archive"

#### Scenario: Counted as never archived
- **GIVEN** a vault in CHF with the holding "Savings" worth 1000 since 13 months ago, archived 6 months ago
- **WHEN** the user undoes the archiving
- **THEN** the net worth 3 months ago is 1000 and the net worth today is 1000

#### Scenario: Recording 0 for the time in between
- **GIVEN** a vault in CHF with the holding "Savings" worth 1000 since 13 months ago, archived 6 months ago and then undone
- **WHEN** the user records 0 for "Savings" 5 months ago and 1000 for 2 months ago
- **THEN** the net worth 3 months ago is 0 and the net worth today is 1000

#### Scenario: No confirmation
- **GIVEN** an open vault with the holding "Savings"
- **WHEN** the user archives "Savings" and then undoes it
- **THEN** neither step asks for a confirmation

### Requirement: Sorting holdings
Solvent SHALL let the user sort the holdings by their own order, by name or by worth, largest first, with "Sort by" beside "Group by" on Holdings. The sort SHALL apply to Holdings and to the recording form and MUST be kept across locking and signing in from another browser. The assets, the debts and the groups SHALL stay as they are, and the sort SHALL apply within each of them. Sorting by worth SHALL use the saved values, so no row moves while the user types in a recording. The own order SHALL be the sort at the start, SHALL begin alphabetically, and a new holding SHALL join at its end.

#### Scenario: Own order at the start
- **GIVEN** an open vault where the holdings "Savings", "Brokerage" and "Cash" were added in that order
- **WHEN** the user opens Holdings
- **THEN** "Sort by" shows the own order and the assets stand in the order "Savings", "Brokerage" and "Cash"

#### Scenario: Sorted by name
- **GIVEN** an open vault with the holdings "Savings", "Brokerage" and "Cash"
- **WHEN** the user sorts by name
- **THEN** the assets stand in the order "Brokerage", "Cash" and "Savings"

#### Scenario: Sorted by worth
- **GIVEN** an open vault with the holdings "Savings" worth 1000, "Brokerage" worth 5000 and "Cash" worth 200, and the debts "Loan" worth -100 and "Mortgage" worth -500000
- **WHEN** the user sorts by worth
- **THEN** the assets stand in the order "Brokerage", "Savings" and "Cash", and the debts in the order "Mortgage" and "Loan"

#### Scenario: Sort within groups
- **GIVEN** a dimension "Liquidity" with the category "Cash", and the holdings "Savings" worth 1000 and "Brokerage" worth 5000 filed in "Cash", and "Gold" worth 100 not filed
- **WHEN** the user sorts by worth
- **THEN** the group "Cash" lists "Brokerage" before "Savings" and the group "Not filed" follows it

#### Scenario: Sort in the recording
- **GIVEN** an open vault with the holdings "Savings" worth 1000 and "Brokerage" worth 5000, sorted by worth
- **WHEN** the user starts a new recording
- **THEN** the table lists "Brokerage" before "Savings"
- **AND WHEN** the user types 9000 for "Savings"
- **THEN** the table still lists "Brokerage" before "Savings"

#### Scenario: Sort kept
- **GIVEN** an open vault with the holdings "Savings" worth 1000 and "Brokerage" worth 5000, sorted by worth
- **WHEN** the user signs in from another browser
- **THEN** "Sort by" shows worth and the assets stand in the order "Brokerage" and "Savings"

#### Scenario: New holding at the end
- **GIVEN** an open vault with the holdings "Savings" and "Brokerage", sorted by the own order
- **WHEN** the user adds the holding "Aardvark" with the value 10
- **THEN** the assets stand in the order "Savings", "Brokerage" and "Aardvark"

### Requirement: Changing the own order
Solvent SHALL offer "Change order" on Holdings only while the sort is the own order. It SHALL show the buttons "Move up" and "Move down" at every row, which move the holding one place within its assets, debts or group, and the new order MUST be kept across locking and signing in from another browser. "Move up" SHALL NOT be offered at the first row and "Move down" SHALL NOT be offered at the last row of a list.

#### Scenario: Holding moved
- **GIVEN** an open vault with the holdings "Savings" and "Brokerage" in that order, sorted by the own order
- **WHEN** the user chooses "Change order" and moves "Brokerage" up
- **THEN** the assets stand in the order "Brokerage" and "Savings"

#### Scenario: Order kept
- **GIVEN** an open vault with the holdings "Savings" and "Brokerage", with "Brokerage" moved up
- **WHEN** the user signs in from another browser
- **THEN** the assets stand in the order "Brokerage" and "Savings"

#### Scenario: Moved in the recording
- **GIVEN** an open vault with the holdings "Savings" and "Brokerage", with "Brokerage" moved up
- **WHEN** the user starts a new recording
- **THEN** the table lists "Brokerage" before "Savings"

#### Scenario: Only with the own order
- **GIVEN** an open vault with the holdings "Savings" and "Brokerage"
- **WHEN** the user sorts by name
- **THEN** "Change order" is not offered

#### Scenario: Ends cannot move further
- **GIVEN** an open vault with the holdings "Savings" and "Brokerage" in that order, sorted by the own order
- **WHEN** the user chooses "Change order"
- **THEN** "Move up" is not offered at "Savings" and "Move down" is not offered at "Brokerage"

#### Scenario: Saving fails
- **GIVEN** an open vault with the holdings "Savings" and "Brokerage" in that order, while the server cannot be reached
- **WHEN** the user chooses "Change order" and moves "Brokerage" up
- **THEN** Solvent says it was not saved and the assets stand in the order "Savings" and "Brokerage"
