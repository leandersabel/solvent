## ADDED Requirements

### Requirement: Choice of period
The main screen SHALL let the user choose the period as the last 12 months, the last 5 years, everything or a custom range with a start and an end date. The period SHALL be the last 12 months until the user chooses another, and SHALL state the dates it covers.

#### Scenario: Default period
- **GIVEN** a vault in CHF with a holding "Savings" worth 1000 since 13 months ago and 1800 since today
- **WHEN** the main screen is shown
- **THEN** the period is the last 12 months and the change reads +800 CHF

#### Scenario: Longer period
- **GIVEN** a vault in CHF with a holding "Savings" worth 500 since 3 years ago, 1000 since 13 months ago and 1800 since today
- **WHEN** the user chooses 5 years
- **THEN** the change reads +1300 CHF

#### Scenario: Everything
- **GIVEN** a vault in CHF with a holding "Savings" worth 500 since 7 years ago and 1800 since today
- **WHEN** the user chooses everything
- **THEN** the change reads +1300 CHF and the period starts on the day of the first value

#### Scenario: Custom range
- **GIVEN** a vault in CHF with a holding "Savings" worth 500 since 3 years ago, 1000 since 2 years ago and 1800 since today
- **WHEN** the user chooses a custom range from 30 months ago to 6 months ago
- **THEN** the change reads +500 CHF and the net worth still shows 1800

#### Scenario: Dates of the period
- **GIVEN** a vault with the date order day-month-year
- **WHEN** the main screen is shown
- **THEN** the period is written with its start and end date in that order

### Requirement: Net worth on a date
Solvent SHALL count the net worth at a date from each holding's latest value on or before that date, converted as in the totals, and SHALL count an archived holding as zero from the day it was archived. A period that starts before the first recorded value SHALL start at that value.

#### Scenario: Start before the first value
- **GIVEN** a vault in CHF with a holding "Savings" worth 1000 since 3 months ago and 1500 since today
- **WHEN** the main screen is shown
- **THEN** the change reads +500 CHF and the period starts on the day of the first value

#### Scenario: Holding in another currency
- **GIVEN** a vault in CHF with a holding "Cash" worth 100 USD at the rate 0.9 since 13 months ago and 100 USD at the rate 1 since today
- **WHEN** the main screen is shown
- **THEN** the change reads +10 CHF

#### Scenario: Archived holding
- **GIVEN** a vault in CHF with the holdings "Savings" worth 1000 since 13 months ago and "Old" worth 300 since 13 months ago, archived 6 months ago
- **WHEN** the main screen is shown
- **THEN** the change reads -300 CHF

### Requirement: Change over a period
The main screen SHALL show the change of the net worth over the chosen period, as the net worth at its end minus the net worth at its start. It SHALL compute the change from the net worth figures as shown, in whole units.

#### Scenario: Fall in net worth
- **GIVEN** a vault in CHF with a holding "Savings" worth 1000 since 13 months ago and 400 since today
- **WHEN** the main screen is shown
- **THEN** the change reads -600 CHF

#### Scenario: Change from the figures as shown
- **GIVEN** a vault with a holding worth 0.40 since 13 months ago and 0.60 since today
- **WHEN** the main screen is shown
- **THEN** the net worth at the start shows as 0, the net worth now shows as 1 and the change reads +1
