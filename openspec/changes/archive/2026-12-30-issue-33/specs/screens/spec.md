## MODIFIED Requirements

### Requirement: Overview
Overview SHALL be the main screen and open first. It SHALL show the net worth as the largest element, the change and the date it counts from above the chart on the left, the choice of period on the right, the chart without a split and "Update all holdings" as its only button. Assets and debts SHALL appear only in the chart. A vault without holdings SHALL show "Add holding" there instead. Overview SHALL fit a screen of 1280 by 900 pixels without scrolling.

#### Scenario: Opens first
- **GIVEN** a vault with a holding
- **WHEN** the user opens the vault
- **THEN** Overview is shown

#### Scenario: Content of Overview
- **GIVEN** an open vault with a holding "Savings" worth 1000 since 13 months ago and 1800 today
- **WHEN** Overview is shown
- **THEN** it shows the net worth, the choice of period, the change and the chart, and its only button besides the menu and the period choice is "Update all holdings"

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
- **THEN** it offers "Add holding" and not "Update all holdings"

#### Scenario: Fits a computer screen
- **GIVEN** a screen of 1280 by 900 pixels and a vault with a holding
- **WHEN** Overview is shown
- **THEN** the page does not scroll
