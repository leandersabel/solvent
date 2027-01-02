## ADDED Requirements

### Requirement: Decimals of amounts
Solvent SHALL show an amount of a metal or of a named unit with the decimals the user typed, on Holdings, on the screen of a holding, in its history and in the recording form, including the last value in gray. Amounts in a currency SHALL stay in whole units. The decimal mark SHALL be a point, or a comma when the user chose the point as the thousands mark.

#### Scenario: Amount of a metal
- **GIVEN** a holding of 0.4 troy ounces of gold
- **WHEN** the user opens Holdings and then the history of that holding
- **THEN** both show the amount 0.4

#### Scenario: Amount of a named unit
- **GIVEN** a holding of 12.5 bottles of wine
- **WHEN** the user opens Holdings
- **THEN** it shows the amount 12.5

#### Scenario: Last value in gray
- **GIVEN** a holding of 0.4 troy ounces of gold
- **WHEN** the user opens the recording form
- **THEN** the last value 0.4 stands in gray in the field of that holding

#### Scenario: Amount in a currency
- **GIVEN** a holding of 100.50 USD
- **WHEN** the user opens Holdings
- **THEN** it shows the amount 101

#### Scenario: Point as thousands mark
- **GIVEN** a vault where the user chose the point as the thousands mark and a holding of 1234.5 bottles of wine
- **WHEN** the user opens Holdings
- **THEN** it shows the amount 1.234,5
