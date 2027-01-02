# screens Specification

## Purpose

Splits Solvent into screens reached by a menu, with Overview as the main screen, and gives every screen one calm look.

## Requirements

### Requirement: Menu
Every screen of an open vault SHALL show the name Solvent, a menu with Overview, Holdings, Over time and Settings, and Lock. The menu SHALL mark the current screen by more than colour. On a computer the name Solvent, the four menu entries and, at the bottom, Lock SHALL stand in a column at the left edge that stays in place while the page scrolls. In a window narrower than 900 pixels the menu SHALL stand on top.

#### Scenario: Menu on every screen
- **GIVEN** an open vault with a holding
- **WHEN** the user visits Overview, Holdings, Over time, Settings, a recording, adding a holding and the history of a holding
- **THEN** each shows the name Solvent, the four menu entries and Lock

#### Scenario: Current screen marked
- **GIVEN** an open vault
- **WHEN** the user opens Holdings
- **THEN** the entry Holdings is marked as current in a way other than colour, and no other entry is

#### Scenario: Menu at the left edge
- **GIVEN** a screen of 1280 by 900 pixels and a vault with a holding
- **WHEN** Holdings is shown
- **THEN** Solvent, the four entries and Lock stand in a column 208 pixels wide at the left edge, Lock is below the entries, and the content is right of the column

#### Scenario: Menu stays while scrolling
- **GIVEN** a screen of 1280 by 500 pixels and a vault with a holding and enough recordings to scroll
- **WHEN** the user scrolls the page down
- **THEN** the menu column is still fully in view at the left edge

#### Scenario: Menu on top in a narrow window
- **GIVEN** a window 800 pixels wide and a vault with a holding
- **WHEN** Holdings is shown
- **THEN** the menu stands above the content and not beside it

### Requirement: Overview
Overview SHALL be the main screen and open first, showing the net worth as the largest element, "Record values" at the top right across from it,, and above the chart one line with the change and its start date and the choice of period. Assets and debts SHALL appear only in the chart. A vault without holdings SHALL show "Add holding" instead of "Record values". The chart SHALL take the height that is left, and Overview SHALL fit a screen of 1280 by 900 pixels without scrolling.

#### Scenario: Opens first
- **GIVEN** a vault with a holding
- **WHEN** the user opens the vault
- **THEN** Overview is shown

#### Scenario: Content of Overview
- **GIVEN** an open vault with a holding "Savings" worth 1000 since 13 months ago and 1800 today
- **WHEN** Overview is shown
- **THEN** it shows the net worth, the choice of period, the change and the chart, and its only button besides the menu and the period choice is "Record values"

#### Scenario: No separate figures
- **GIVEN** an open vault with a holding "Savings" worth 1000 since 13 months ago and 1800 today
- **WHEN** Overview is shown
- **THEN** the assets and debts appear only as labels of the chart, and no figure for the net worth at the start is shown

#### Scenario: Change above the chart
- **GIVEN** an open vault with a holding "Savings" worth 1000 since 13 months ago and 1800 today
- **WHEN** Overview is shown on a computer screen
- **THEN** the change and the date it counts from stand on one line above the chart on the left, and the choice of period stands on the same line to the right of them

#### Scenario: Record values at the top right
- **GIVEN** a screen of 1280 by 900 pixels and a vault with a holding
- **WHEN** Overview is shown
- **THEN** "Record values" stands at the right edge of the content, level with the net worth, and above the chart

#### Scenario: Empty vault
- **GIVEN** a vault without holdings
- **WHEN** Overview is shown
- **THEN** it offers "Add holding" and not "Record values"

#### Scenario: Fits a computer screen
- **GIVEN** a screen of 1280 by 900 pixels and a vault with a holding
- **WHEN** Overview is shown
- **THEN** the page does not scroll

#### Scenario: Chart takes the height that is left
- **GIVEN** a vault with a holding and a screen of 1280 by 900 pixels, then one of 1280 by 1100 pixels
- **WHEN** Overview is shown on each
- **THEN** the chart is taller on the second screen than on the first, and neither scrolls

### Requirement: Holdings screen
Holdings SHALL hold the list of holdings as a balance sheet, the choice of the dimension that groups the assets, "Add holding", "Record values" and the archived holdings, which SHALL be folded away below the sum until the user opens them. The title, the choice of grouping and the buttons SHALL share one line.

#### Scenario: Content of Holdings
- **GIVEN** a vault with the holding "Savings" and the archived holding "Old"
- **WHEN** the user opens Holdings
- **THEN** it lists "Savings", offers "Add holding" and "Record values", and does not show "Old" until the user opens the archived holdings

#### Scenario: Title and buttons on one line
- **GIVEN** a screen of 1280 by 900 pixels, and a vault with a dimension and a holding
- **WHEN** Holdings is shown
- **THEN** the title, the choice of grouping, "Add holding" and "Record values" stand on one line

### Requirement: Over time
Over time SHALL be arranged like Overview. One line SHALL hold the net worth at the start and at the end, each with its date, and the change. The next line SHALL hold the choices of period, of chart and of a split by a dimension. The chart SHALL take the height that is left. Its numbers SHALL follow as a table that is folded away until the user opens it. Over time SHALL fit a screen of 1280 by 900 pixels without scrolling while the table is folded.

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

### Requirement: Screens without a menu entry
Recording values, adding a holding and a single holding with its history SHALL each have a screen of their own with a clear way back.

#### Scenario: Update all holdings
- **GIVEN** a vault with a holding
- **WHEN** the user chooses "Record values" on Overview
- **THEN** a screen of its own shows the recording, and its way back leads to the screen the user came from

#### Scenario: Adding a holding
- **GIVEN** an open vault
- **WHEN** the user chooses "Add holding" on Holdings
- **THEN** a screen of its own shows the form, and after saving the holding the list shows it

#### Scenario: A single holding
- **GIVEN** a vault with the holding "Savings"
- **WHEN** the user chooses "Savings" on Holdings
- **THEN** a screen of its own shows its history, and its way back leads to Holdings

### Requirement: Same period everywhere
The period chosen on Overview SHALL also apply on Over time, and the other way round.

#### Scenario: Period carries over
- **GIVEN** a vault with values 3 years ago and today
- **WHEN** the user chooses 5 years on Overview and opens Over time
- **THEN** Over time shows 5 years, and choosing everything there makes Overview show everything

### Requirement: Back button
The browser's back button SHALL lead to the previous screen and MUST NOT lock the vault. The address of a screen MUST NOT contain a name, a value or anything else from the vault.

#### Scenario: Back to the previous screen
- **GIVEN** an open vault on Overview
- **WHEN** the user opens Holdings and presses the browser's back button
- **THEN** Overview is shown and the vault is open

#### Scenario: Addresses hold nothing from the vault
- **GIVEN** a vault with a holding "Savings" worth 1234
- **WHEN** the user visits every screen, including the history of "Savings"
- **THEN** no address contains "Savings", "1234" or the username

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

### Requirement: Nothing is lost
Everything the user can do in Solvent SHALL stay possible in the new screens.

#### Scenario: Correcting a value
- **GIVEN** a vault with the holding "Savings" worth 1000
- **WHEN** the user opens its history, corrects the value to 1100 and goes back to Holdings
- **THEN** the list shows "Savings" with 1100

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

### Requirement: One calm look
Every screen SHALL have a page colour of #eef5f7, text and the main button in #0b3b47, secondary text in #456c77, thin lines in #d3e2e6 and borders of fields and secondary buttons in #9fbfc7. The typeface SHALL be Hanken Grotesk, served by Solvent itself. The net worth on Overview SHALL be 80 pixels in weight 300, screen titles 22 in weight 500, headings inside a screen 16 in weight 600, text 14, and table headings and notes 13.

#### Scenario: Colours and type
- **GIVEN** a vault with a holding
- **WHEN** Overview is shown on a computer screen
- **THEN** the page colour is #eef5f7, the net worth is 80 pixels in weight 300 in #0b3b47, and the typeface is Hanken Grotesk loaded from Solvent's own server

#### Scenario: Titles and headings
- **GIVEN** a vault with a holding
- **WHEN** Holdings is shown on a computer screen
- **THEN** the title "Holdings" is 22 pixels in weight 500, the headings "Assets" and "Debts" are 16 pixels in weight 600, and a table heading is 13 pixels

#### Scenario: No dark theme
- **GIVEN** a browser that prefers a dark colour scheme
- **WHEN** Overview is shown
- **THEN** the page colour is still #eef5f7

### Requirement: Shapes
Content SHALL fill the space beside the menu and SHALL stop growing at 1600 pixels. Panels SHALL be white with a 1 pixel line in #d3e2e6, 8 pixel corners and no shadow. Buttons and fields SHALL have 6 pixel corners. Only actions SHALL look like buttons. Each screen SHALL have one filled button, and all others SHALL be outlined or plain.

#### Scenario: Shapes
- **GIVEN** a vault with a holding
- **WHEN** Holdings is shown on a computer screen
- **THEN** panels have a 1 pixel line in #d3e2e6, 8 pixel corners and no shadow, buttons and fields have 6 pixel corners, and exactly one button is filled

#### Scenario: Content fills the width
- **GIVEN** a screen of 1280 by 900 pixels and a vault with a holding
- **WHEN** Holdings is shown
- **THEN** the content reaches from the menu column to the right edge apart from its padding

#### Scenario: Very wide screen
- **GIVEN** a screen of 2400 by 1000 pixels and a vault with a holding
- **WHEN** Holdings is shown
- **THEN** the content is at most 1600 pixels wide

### Requirement: Compact on a computer, large on touch
With a fine pointer, buttons and fields SHALL be 32 pixels high, fields inside a table 28 and table rows 36. When the main pointer is coarse, buttons, fields and links in lists SHALL be at least 44 pixels high. The size SHALL follow the pointer and not the width of the window.

#### Scenario: Compact with a mouse
- **GIVEN** a computer with a mouse, a screen of 1280 by 900 pixels and a vault with a holding
- **WHEN** Holdings is shown
- **THEN** buttons are 32 pixels high

#### Scenario: Large on a touch screen
- **GIVEN** a touch screen 390 pixels wide and a vault with a holding
- **WHEN** Holdings is shown
- **THEN** buttons and the choice of grouping are at least 44 pixels high

#### Scenario: Size follows the pointer
- **GIVEN** a touch screen of 1280 by 900 pixels and a vault with a holding
- **WHEN** Holdings is shown
- **THEN** buttons are at least 44 pixels high

### Requirement: Holdings open by name
The name of a holding in a list SHALL be plain text that opens the holding, and a click anywhere in its row SHALL do the same. The keyboard SHALL reach it too.

#### Scenario: Name is not a button
- **GIVEN** a vault with the holding "Savings"
- **WHEN** Holdings is shown
- **THEN** "Savings" has no border and no fill

#### Scenario: Click on the row
- **GIVEN** a vault with the holding "Savings" worth 1000
- **WHEN** the user clicks the value in the row of "Savings"
- **THEN** the screen of "Savings" is shown

#### Scenario: Keyboard
- **GIVEN** a vault with the holding "Savings"
- **WHEN** the user moves to "Savings" with the Tab key and presses Enter
- **THEN** the screen of "Savings" is shown

### Requirement: Adding a holding on a computer
On a computer, the fields for adding a holding SHALL stand in one panel that is only as wide as its content needs, with related fields such as unit and value on one line.

#### Scenario: One panel
- **GIVEN** a screen of 1280 by 900 pixels and an open vault
- **WHEN** the user opens "Add holding"
- **THEN** the fields stand in one panel that is narrower than the content area, and the unit and the value stand on one line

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
