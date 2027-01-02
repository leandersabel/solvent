## ADDED Requirements

### Requirement: Order of dimensions and categories
Solvent SHALL let the user move each dimension among the dimensions and each category within its dimension up and down, with the buttons "Move up" and "Move down", and MUST keep that order across locking and signing in from another browser. A new dimension or category SHALL join at the end. The first dimension SHALL group the holdings and the order of the categories SHALL decide their place.

#### Scenario: Dimension moved
- **GIVEN** the dimensions "Liquidity" and "Region" in that order
- **WHEN** the user moves "Region" up
- **THEN** the dimensions show "Region" before "Liquidity"

#### Scenario: Category moved
- **GIVEN** a dimension "Liquidity" with the categories "Cash" and "Locked" in that order
- **WHEN** the user moves "Locked" up
- **THEN** "Liquidity" shows "Locked" before "Cash"

#### Scenario: Order kept
- **GIVEN** the dimensions "Liquidity" and "Region", with "Region" moved up
- **WHEN** the user signs in from another browser
- **THEN** the dimensions show "Region" before "Liquidity"

#### Scenario: First dimension groups
- **GIVEN** the dimensions "Liquidity" and "Region", the holding "Savings" worth 1000 filed in "Home" under "Region"
- **WHEN** the user moves "Region" up and opens Holdings
- **THEN** the assets are grouped by "Region"

#### Scenario: Ends cannot move further
- **GIVEN** the dimensions "Liquidity" and "Region" in that order
- **WHEN** the user looks at the dimensions
- **THEN** "Move up" is not offered at "Liquidity" and "Move down" is not offered at "Region"

#### Scenario: New ones at the end
- **GIVEN** the dimensions "Liquidity" and "Region", with "Region" moved up, and "Liquidity" with the category "Cash"
- **WHEN** the user adds the dimension "Currency" and the category "Locked" to "Liquidity"
- **THEN** the dimensions show "Region", "Liquidity" and "Currency" in that order, and "Liquidity" shows "Cash" before "Locked"

#### Scenario: Saving fails
- **GIVEN** the dimensions "Liquidity" and "Region", while the server cannot be reached
- **WHEN** the user moves "Region" up
- **THEN** Solvent says it was not saved and the dimensions show "Liquidity" before "Region"
