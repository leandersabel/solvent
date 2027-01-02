## ADDED Requirements

### Requirement: Rate shared by holdings
Holdings in the same unit SHALL share one rate per date. While the user changes the rate of a date that already has one, when correcting a value and when adding a holding, Solvent SHALL say beside the rate field which other holdings, archived ones included, have a value on that date in that unit and change with it. The line SHALL disappear when the rate equals the recorded one again, and SHALL NOT appear when no other holding changes. Solvent MUST NOT ask for a confirmation.

#### Scenario: Other holdings named when correcting
- **GIVEN** the holdings "Savings USD" and "Broker" in USD, both with a value and the rate 0.9 on a date
- **WHEN** the user starts correcting the value of "Savings USD" for that date and changes the rate to 0.85
- **THEN** a line beside the rate field says that "Broker" changes on that date
- **AND WHEN** the user changes the rate back to 0.9
- **THEN** the line is gone

#### Scenario: Other holdings named when adding
- **GIVEN** the holding "Savings USD" in USD with the rate 0.9 on a date
- **WHEN** the user adds the holding "Broker" in USD for that date and changes the rate to 0.85
- **THEN** a line beside the rate field says that "Savings USD" changes on that date

#### Scenario: Archived holding named
- **GIVEN** an archived holding "Old USD" and the holding "Savings USD" in USD with the rate 0.9 on a date
- **WHEN** the user starts correcting the value of "Savings USD" for that date and changes the rate to 0.85
- **THEN** the line beside the rate field names "Old USD"

#### Scenario: No other holding
- **GIVEN** a single holding in USD with the rate 0.9 on a date
- **WHEN** the user starts correcting its value for that date and changes the rate to 0.85
- **THEN** no line about other holdings appears
