## RENAMED Requirements

- FROM: `### Requirement: Correct and Remove in the row`
- TO: `### Requirement: Correct in the row`

## MODIFIED Requirements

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
