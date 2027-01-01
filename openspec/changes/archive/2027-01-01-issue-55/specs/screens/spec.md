## MODIFIED Requirements

### Requirement: Over time
Over time SHALL be arranged like Overview. One line SHALL hold the net worth at the start and at the end, each with its date, and the change. The next line SHALL hold the choice of period, the choice between the chart of assets and debts and the chart of the net worth alone, and the choice of a split by a dimension. The chart SHALL take the height that is left. The numbers of the chart SHALL follow below as a table that is folded away until the user opens it. Over time SHALL fit a screen of 1280 by 900 pixels without scrolling while the table is folded.

#### Scenario: Content of Over time
- **GIVEN** a vault in CHF with a holding "Savings" worth 1000 since 13 months ago and 1800 today
- **WHEN** the user opens Over time
- **THEN** it shows the choice of period, a net worth at the start of 1000 and at the end of 1800 each with its date, the change +800, the chart and a closed table that the user can open

#### Scenario: Figures on one line
- **GIVEN** a screen of 1280 by 900 pixels and a vault with a holding "Savings" worth 1000 since 13 months ago and 1800 today
- **WHEN** Over time is shown
- **THEN** the net worth at the start, the net worth at the end and the change stand on one line, and the choices of period, chart and split stand on the next line below it

#### Scenario: Chart takes the height that is left
- **GIVEN** a vault with a holding, and a screen of 1280 by 900 pixels, then one of 1280 by 1100 pixels
- **WHEN** Over time is shown on each
- **THEN** the chart is taller on the second screen than on the first, and neither scrolls

### Requirement: Settings
Settings SHALL hold dimensions, the way dates and numbers are written, the password, sign-ins, backups and deleting the account, all in one panel, one section below the other. Each section SHALL show its name on the left and its fields on the right. Dimensions and their categories SHALL form one table with "Rename" and "Delete" in each row, and "Add category" in the row of a dimension. The field for a new name SHALL appear only when the user asks for it with "Add dimension", "Add category" or "Rename".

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
- **THEN** one table lists "Liquidity" followed by "Cash" and "Investments", each row offers "Rename" and "Delete", and the row of "Liquidity" also offers "Add category"

#### Scenario: Field for a name on request
- **GIVEN** a vault with the dimension "Liquidity"
- **WHEN** Settings is shown, and the user then chooses "Add dimension"
- **THEN** no field for a name is shown at first, and after the choice one appears

#### Scenario: Settings on a phone
- **GIVEN** a screen 390 pixels wide and an open vault
- **WHEN** the user visits Settings
- **THEN** each section shows its name above its fields, the page is not wider than the display, and every function can be used

### Requirement: Screens before the vault is open
Signing in and creating a vault SHALL keep their arrangement and take the sizes of the other screens, and SHALL have the same look, without the menu. The administration SHALL have the same look without the menu and list people and invites as tables.

#### Scenario: Sign-in without menu
- **GIVEN** a person who is not signed in
- **WHEN** the sign-in screen is shown
- **THEN** it has the same page colour and typeface as Overview and shows no menu

#### Scenario: Sign-in sizes
- **GIVEN** a computer with a mouse and a person who is not signed in
- **WHEN** the sign-in screen is shown
- **THEN** its fields and buttons are 32 pixels high

#### Scenario: Administration as tables
- **GIVEN** an administrator with one open invite and another account
- **WHEN** the administration is shown
- **THEN** the open invites and the accounts are each listed as a table

### Requirement: Work on a phone
On a phone every screen SHALL work end to end with its parts stacked. The result bar of the recording SHALL stay at the bottom of the display.

#### Scenario: Every screen on a phone
- **GIVEN** a screen 390 pixels wide and a vault with a holding
- **WHEN** the user visits every screen
- **THEN** none is wider than the display and each of its functions can be used

#### Scenario: Result bar on a phone
- **GIVEN** a screen 390 pixels wide and a vault with 40 holdings
- **WHEN** the user opens a new recording and scrolls to the last field
- **THEN** the resulting net worth, "Cancel" and "Save" are still in view at the bottom

### Requirement: Recording on a computer
On a computer, the recording screen SHALL show the list of recordings on the left and, right of it, the title, the date and the rates on one line above the form, with the form below. Rates that do not fit on the line SHALL wrap below it and stay above the form. The form SHALL give each holding one line with its name, the date and age of its last value, the field with its unit, "Unchanged" where it applies, and the change in the main currency that the entry causes. The result bar SHALL stand at the bottom. The screen SHALL fit the width of a screen of 1280 pixels without scrolling sideways. On a phone the parts SHALL stack. "Change date" and "Delete recording" of an existing recording SHALL stand on the line with the title.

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

#### Scenario: Change date and Delete recording beside the title
- **GIVEN** a screen of 1280 by 900 pixels and a vault with a recording of today
- **WHEN** the user opens that recording
- **THEN** "Change date" and "Delete recording" stand on the line with the title

#### Scenario: Stacked on a phone
- **GIVEN** a screen 390 pixels wide and a vault with two recordings
- **WHEN** the user opens a recording
- **THEN** the form, the resulting net worth and the rates can be used and the page is not wider than the display

## ADDED Requirements

### Requirement: Adding a holding on a computer
On a computer, the fields for adding a holding SHALL stand in one panel that is only as wide as its content needs, with related fields such as unit and value on one line.

#### Scenario: One panel
- **GIVEN** a screen of 1280 by 900 pixels and an open vault
- **WHEN** the user opens "Add holding"
- **THEN** the fields stand in one panel that is narrower than the content area, and the unit and the value stand on one line
