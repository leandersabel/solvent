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
Solvent SHALL let the user enter values for all active holdings on one date in one pass, with each holding's last value and its date in view. The date starts as today.

#### Scenario: Several values in one pass
- **GIVEN** an open vault with the holdings "Savings" worth 1000 and "Mortgage" worth -500000
- **WHEN** the user updates all holdings with 1200 for "Savings" and -490000 for "Mortgage"
- **THEN** the list of holdings shows "Savings" with 1200 and "Mortgage" with -490000, both with today as their date, and the net worth shows -488800

#### Scenario: Last values in view
- **GIVEN** an open vault with the holding "Savings" worth 1000 for a date a month ago
- **WHEN** the user starts updating all holdings
- **THEN** the row of "Savings" shows 1000 and that date

#### Scenario: Not a number
- **WHEN** the user tries to update a holding with the value "abc"
- **THEN** nothing is recorded and Solvent asks for a number

#### Scenario: Saving fails
- **GIVEN** an open vault while the server cannot be reached
- **WHEN** the user updates all holdings
- **THEN** Solvent says it was not saved and the form keeps what the user entered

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
