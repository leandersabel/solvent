## MODIFIED Requirements

### Requirement: Filing holdings
Solvent SHALL let the user file a holding in one category of each dimension, change it and take it out again, and MUST show where the holding is filed in every dimension on the screen of that holding.

#### Scenario: Holding filed
- **GIVEN** a dimension "Liquidity" with the categories "Cash" and "Locked", and the holding "Savings" worth 1000
- **WHEN** the user files "Savings" in "Cash" under "Liquidity"
- **THEN** the screen of "Savings" shows "Liquidity" and "Cash"

#### Scenario: Filing changed
- **GIVEN** the holding "Savings" filed in "Cash" under "Liquidity"
- **WHEN** the user files it in "Locked" instead
- **THEN** the screen of "Savings" shows "Locked" and no "Cash"

#### Scenario: Filing removed
- **GIVEN** the holding "Savings" filed in "Cash" under "Liquidity"
- **WHEN** the user takes it out of "Liquidity"
- **THEN** the screen of "Savings" shows no "Liquidity" and no "Cash"

#### Scenario: Filing kept
- **GIVEN** the holding "Savings" filed in "Cash" under "Liquidity"
- **WHEN** the user signs in from another browser
- **THEN** the screen of "Savings" shows "Liquidity" and "Cash"

#### Scenario: Archived holding
- **GIVEN** the holding "Savings" filed in "Cash" under "Liquidity"
- **WHEN** the user archives "Savings"
- **THEN** the history of "Savings" still shows it filed in "Cash" under "Liquidity"

#### Scenario: Saving fails
- **GIVEN** an open vault while the server cannot be reached
- **WHEN** the user files a holding
- **THEN** Solvent says it was not saved and the holding stays as it was

#### Scenario: Every dimension on the screen of the holding
- **GIVEN** the dimensions "Liquidity" and "Region", and the holding "Savings" filed in "Cash" under "Liquidity" only
- **WHEN** the user opens the screen of "Savings"
- **THEN** it shows "Cash" under "Liquidity" and that it is not filed under "Region"

### Requirement: Changing dimensions under filed holdings
Solvent SHALL treat a holding as not filed along a dimension once its category or the dimension is deleted, and MUST keep its filing in the other dimensions and its values.

#### Scenario: Category deleted
- **GIVEN** the holding "Savings" worth 1000 filed in "Cash" under "Liquidity" and in "Home" under "Region"
- **WHEN** the user deletes the category "Cash"
- **THEN** the screen of "Savings" shows no "Cash", still shows "Home", and its value is 1000

#### Scenario: Dimension deleted
- **GIVEN** the holding "Savings" worth 1000 filed in "Cash" under "Liquidity" and in "Home" under "Region"
- **WHEN** the user deletes the dimension "Liquidity" and confirms
- **THEN** the screen of "Savings" shows no "Liquidity" and no "Cash", still shows "Home", and its value is 1000

#### Scenario: Category renamed
- **GIVEN** the holding "Savings" filed in "Cash" under "Liquidity"
- **WHEN** the user renames the category "Cash" to "Instant"
- **THEN** the screen of "Savings" shows "Instant"
