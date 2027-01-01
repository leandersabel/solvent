## MODIFIED Requirements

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
