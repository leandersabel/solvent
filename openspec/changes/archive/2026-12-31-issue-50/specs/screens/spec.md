# Spec Delta

## MODIFIED Requirements

### Requirement: Menu
Every screen of an open vault SHALL show the name Solvent, a menu with Overview, Holdings, Over time and Settings, and Lock. The menu SHALL mark the current screen by more than colour.

#### Scenario: Menu on every screen
- **GIVEN** an open vault with a holding
- **WHEN** the user visits Overview, Holdings, Over time, Settings, a recording, adding a holding and the history of a holding
- **THEN** each shows the name Solvent, the four menu entries and Lock

#### Scenario: Current screen marked
- **GIVEN** an open vault
- **WHEN** the user opens Holdings
- **THEN** the entry Holdings is marked as current in a way other than colour, and no other entry is

### Requirement: Overview
Overview SHALL be the main screen and open first. It SHALL show the net worth as the largest element, the change and the date it counts from above the chart on the left, the choice of period on the right, the chart without a split and "Record values" as its only button. Assets and debts SHALL appear only in the chart. A vault without holdings SHALL show "Add holding" there instead. Overview SHALL fit a screen of 1280 by 900 pixels without scrolling.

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
- **THEN** the change and the date it counts from stand above the chart on the left, and the choice of period stands above the chart to the right of them

#### Scenario: Empty vault
- **GIVEN** a vault without holdings
- **WHEN** Overview is shown
- **THEN** it offers "Add holding" and not "Record values"

#### Scenario: Fits a computer screen
- **GIVEN** a screen of 1280 by 900 pixels and a vault with a holding
- **WHEN** Overview is shown
- **THEN** the page does not scroll

### Requirement: Holdings screen
Holdings SHALL hold the list of holdings as a balance sheet, the choice of the dimension that groups the assets, "Add holding", "Record values" and the archived holdings, which SHALL be folded away below the sum until the user opens them.

#### Scenario: Content of Holdings
- **GIVEN** a vault with the holding "Savings" and the archived holding "Old"
- **WHEN** the user opens Holdings
- **THEN** it lists "Savings", offers "Add holding" and "Record values", and does not show "Old" until the user opens the archived holdings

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

## ADDED Requirements

### Requirement: Recording on a computer
On a computer, the recording screen SHALL show the list of recordings on the left, the form in the middle and the resulting net worth with the rates beside the form, all at the same time, and SHALL fit the width of a screen of 1280 pixels without scrolling sideways. On a phone the parts SHALL stack.

#### Scenario: Side by side
- **GIVEN** a screen of 1280 by 900 pixels and a vault with two recordings
- **WHEN** the user opens a recording
- **THEN** the list, the form and the resulting net worth are in view at the same time, the list is left of the form, and the page does not scroll sideways

#### Scenario: Stacked on a phone
- **GIVEN** a screen 390 pixels wide and a vault with two recordings
- **WHEN** the user opens a recording
- **THEN** the form, the resulting net worth and the rates can be used and the page is not wider than the display
