## MODIFIED Requirements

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

## ADDED Requirements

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
