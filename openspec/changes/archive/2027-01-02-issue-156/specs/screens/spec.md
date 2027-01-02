## ADDED Requirements

### Requirement: Destructive actions stand apart and ask first
Every action that destroys something SHALL stand apart from the actions the user needs often and SHALL ask before it acts. The question SHALL name what will be lost. It SHALL need no typing. The button that confirms MUST NOT appear where the button that asked stood, so that a double click does not confirm.

#### Scenario: Question names the value and its date
- **GIVEN** a vault with the holding "Savings" worth 1000 for today
- **WHEN** the user starts correcting that value and chooses "Remove"
- **THEN** Solvent asks whether to remove the value 1000 of today, and the value remains

#### Scenario: Question names the holdings in a category
- **GIVEN** a dimension "Liquidity" with the category "Cash" and two holdings filed in "Cash"
- **WHEN** the user chooses "Edit" at "Cash" and then "Delete"
- **THEN** Solvent asks whether to delete "Cash" and says that 2 holdings are filed in it, and "Cash" remains

#### Scenario: Double click does not confirm
- **GIVEN** a vault with the holding "Savings" worth 1000 for today
- **WHEN** the user double-clicks "Delete" on the screen of "Savings"
- **THEN** Solvent asks and "Savings" remains
- **AND** the button that confirms is not where "Delete" stood

#### Scenario: Cancelled
- **GIVEN** Solvent asks whether to delete "Savings"
- **WHEN** the user chooses "Cancel"
- **THEN** the question is gone and "Savings" remains

### Requirement: Recording screen on a computer
On a computer, the recording screen SHALL show the list of recordings left of the title, date and rates on one line above the form. The form SHALL give each holding one line with its name, the date and age of its last value, its field with unit, "Unchanged" if it applies and the change in the main currency. "Change date" SHALL stand on the title line and "Delete recording" at the end of the form. The page SHALL fit 1280 pixels and stack on a phone, and rates that do not fit SHALL wrap.

#### Scenario: Side by side
- **GIVEN** a screen of 1280 by 900 pixels and a vault with two recordings
- **WHEN** the user opens a recording
- **THEN** the list, the form and the resulting net worth are in view at the same time, the list is left of the form, and the page does not scroll sideways

#### Scenario: Title, date and rates on one line
- **GIVEN** a screen of 1280 by 900 pixels and a vault in CHF with a holding in USD
- **WHEN** the user opens a new recording
- **THEN** the title, the date and the rate of USD stand on one line above the form

#### Scenario: Many rates wrap
- **GIVEN** a screen of 1280 by 900 pixels and a vault in CHF with holdings in USD, EUR, GBP, JPY, SEK, NOK and gold
- **WHEN** the user opens a new recording
- **THEN** the rates that do not fit beside the title wrap below it, and all of them stand above the form

#### Scenario: One line per holding
- **GIVEN** a screen of 1280 by 900 pixels and a vault in CHF with the holding "Brokerage" in USD worth 100 from a month ago
- **WHEN** the user opens a new recording
- **THEN** the row of "Brokerage" is one line that holds its name, the date and age of its last value, the field with "USD", "Unchanged" and the change in CHF

#### Scenario: Change per holding
- **GIVEN** a vault in CHF with the holding "Savings" worth 1000 from a month ago
- **WHEN** the user opens a new recording and types 1200 for "Savings"
- **THEN** the row of "Savings" shows the change +200

#### Scenario: Change date beside the title and Delete recording at the end
- **GIVEN** a screen of 1280 by 900 pixels and a vault with a recording of today
- **WHEN** the user opens that recording
- **THEN** "Change date" stands on the line with the title, and "Delete recording" stands below the last holding of the form and not on the line with the title

#### Scenario: Stacked on a phone
- **GIVEN** a screen 390 pixels wide and a vault with recordings of holdings in CHF, EUR and gold and a debt
- **WHEN** the user opens a recording
- **THEN** the form, the resulting net worth and the rates can be used, the result bar's Cancel and Save and the name of each holding are fully visible, and the page is not wider than the display

## MODIFIED Requirements

### Requirement: Settings
Settings SHALL hold dimensions, the way dates and numbers are written, the password, sign-ins, backups and deleting the account in one panel, one section below the other, each with its name on the left and its fields on the right. Dimensions and their categories SHALL form one table with "Edit" in each row and "Add category" in the row of a dimension. A field for a name SHALL appear only on "Add dimension", "Add category" or "Edit".

#### Scenario: Content of Settings
- **GIVEN** an open vault
- **WHEN** the user opens Settings
- **THEN** it offers dimensions, the date format, the thousands mark, changing the password, backups and deleting the account

#### Scenario: One panel
- **GIVEN** a screen of 1280 by 900 pixels and an open vault
- **WHEN** Settings is shown
- **THEN** all sections stand in one panel, one below the other, each with its name left of its fields

#### Scenario: Dimensions as a table
- **GIVEN** a vault with the dimension "Liquidity" with the categories "Cash" and "Investments"
- **WHEN** Settings is shown
- **THEN** one table lists "Liquidity" followed by "Cash" and "Investments", each row offers "Edit" and no "Rename" or "Delete", and the row of "Liquidity" also offers "Add category"

#### Scenario: Field for a name on request
- **GIVEN** a vault with the dimension "Liquidity"
- **WHEN** Settings is shown, and the user then chooses "Add dimension"
- **THEN** no field for a name is shown at first, and after the choice one appears

#### Scenario: Settings on a phone
- **GIVEN** a screen 390 pixels wide and an open vault
- **WHEN** Holdings is shown
- **THEN** the content is at most 1600 pixels wide

## REMOVED Requirements

### Requirement: Recording on a computer
**Reason**: Replaced by "Recording screen on a computer", which puts "Delete recording" at the end of the form.
**Migration**: None.
