## MODIFIED Requirements

### Requirement: Change over a period
The main screen and Over time SHALL show the change of the net worth over the chosen period, as the net worth at its end minus the net worth at its start. They SHALL compute the change from the net worth figures as shown, in whole units. They SHALL also show the change in percent of the net worth at the start of the period, over the whole period, with one decimal. They SHALL show no percentage when the net worth at the start is zero or negative.

#### Scenario: Fall in net worth
- **GIVEN** a vault in CHF with a holding "Savings" worth 1000 since 13 months ago and 400 since today
- **WHEN** the main screen is shown
- **THEN** the change reads -600 CHF

#### Scenario: Change from the figures as shown
- **GIVEN** a vault with a holding worth 0.40 since 13 months ago and 0.60 since today
- **WHEN** the main screen is shown
- **THEN** the net worth at the start shows as 0, the net worth now shows as 1 and the change reads +1

#### Scenario: Change in percent
- **GIVEN** a vault in CHF with a holding "Savings" worth 1000 since 13 months ago and 1031 since today
- **WHEN** the main screen is shown
- **THEN** the change reads +31 CHF (+3.1%)

#### Scenario: Fall in percent
- **GIVEN** a vault in CHF with a holding "Savings" worth 1000 since 13 months ago and 400 since today
- **WHEN** the main screen is shown
- **THEN** the change reads -600 CHF (-60.0%)

#### Scenario: Percent over the whole period
- **GIVEN** a vault in CHF with a holding "Savings" worth 500 since 3 years ago and 1000 since today
- **WHEN** the user chooses 5 years
- **THEN** the change reads +500 CHF (+100.0%)

#### Scenario: Percent on Over time
- **GIVEN** a vault in CHF with a holding "Savings" worth 1000 since 13 months ago and 1031 since today
- **WHEN** the user opens Over time
- **THEN** the change reads +31 CHF (+3.1%)

#### Scenario: No percent from zero
- **GIVEN** a vault in CHF with a holding "Savings" worth 0 since 13 months ago and 500 since today
- **WHEN** the main screen is shown
- **THEN** the change reads +500 CHF with no percentage

#### Scenario: No percent from a negative start
- **GIVEN** a vault in CHF with a holding "Loan" worth -1000 since 13 months ago and -400 since today
- **WHEN** the main screen is shown
- **THEN** the change reads +600 CHF with no percentage

#### Scenario: Recordings keep the amount only
- **GIVEN** a vault in CHF with a holding "Savings" worth 1000 since 13 months ago and 1200 since today
- **WHEN** the user opens the recording of today
- **THEN** the change of the recording reads +200 with no percentage
