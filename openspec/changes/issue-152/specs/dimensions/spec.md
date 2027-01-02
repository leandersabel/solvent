## ADDED Requirements

### Requirement: Filing a holding while adding it
When the user has dimensions, the form for adding a holding SHALL offer one choice per dimension, with the categories of that dimension and "Not filed", and "Not filed" SHALL be chosen at the start. The holding SHALL be filed as chosen once added. Adding it without filing it SHALL work, and nothing SHALL point out that it is not filed.

#### Scenario: Filed while adding
- **GIVEN** the dimensions "Liquidity" with the categories "Cash" and "Locked", and "Region" with the category "Home"
- **WHEN** the user adds the holding "Savings" worth 1000, choosing "Cash" under "Liquidity" and "Home" under "Region"
- **THEN** the screen of "Savings" shows "Cash" under "Liquidity" and "Home" under "Region"

#### Scenario: Choices at the start
- **GIVEN** a dimension "Liquidity" with the categories "Cash" and "Locked"
- **WHEN** the user opens the form for adding a holding
- **THEN** it shows the choice "Liquidity" with "Not filed", "Cash" and "Locked", and "Not filed" is chosen

#### Scenario: Added without filing
- **GIVEN** a dimension "Liquidity" with the category "Cash"
- **WHEN** the user adds the holding "Savings" worth 1000 and leaves "Liquidity" at "Not filed"
- **THEN** the screen of "Savings" shows that it is not filed under "Liquidity" and nothing flags it as missing

#### Scenario: Without dimensions
- **GIVEN** an open vault without dimensions
- **WHEN** the user opens the form for adding a holding
- **THEN** the form shows no choice of category

#### Scenario: Not saved
- **GIVEN** a dimension "Liquidity" with the category "Cash", while the server cannot be reached
- **WHEN** the user adds a holding and chooses "Cash"
- **THEN** Solvent says it was not saved, the list does not show it and the form keeps the choice "Cash"
