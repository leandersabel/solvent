## MODIFIED Requirements

### Requirement: Defining dimensions
Solvent SHALL let the user add, rename and delete dimensions, each with categories the user names, and MUST keep them across locking and signing in. A row of a dimension or category SHALL offer "Edit", which shows the name with "Save" and "Cancel" and with "Delete" set apart from them. Deleting SHALL ask first and name how many holdings are filed in the dimension or category.

#### Scenario: Dimension added
- **GIVEN** an open vault
- **WHEN** the user adds the dimension "Liquidity" with the categories "Cash" and "Locked"
- **THEN** the dimensions show "Liquidity" with "Cash" and "Locked"

#### Scenario: Dimension renamed
- **GIVEN** a dimension "Liquidity" with the category "Cash"
- **WHEN** the user renames it to "Access"
- **THEN** the dimensions show "Access" with "Cash" and no "Liquidity"

#### Scenario: Category added, renamed and deleted
- **GIVEN** a dimension "Liquidity" with the category "Cash"
- **WHEN** the user adds the category "Locked", renames "Cash" to "Instant" and deletes "Locked" and confirms
- **THEN** "Liquidity" shows the category "Instant" only

#### Scenario: Category delete not confirmed
- **GIVEN** a dimension "Liquidity" with the category "Cash"
- **WHEN** the user asks to delete "Cash" and does not confirm
- **THEN** "Liquidity" shows the category "Cash"

#### Scenario: Delete apart while editing
- **GIVEN** a dimension "Liquidity" with the category "Cash"
- **WHEN** the user chooses "Edit" at "Liquidity"
- **THEN** the row shows the name with "Save", "Cancel" and "Delete", and "Delete" is at least 24 pixels away from "Save" and from "Cancel"

#### Scenario: Editing cancelled
- **GIVEN** a dimension "Liquidity"
- **WHEN** the user chooses "Edit", types "Access" and chooses "Cancel"
- **THEN** the dimensions show "Liquidity" and no "Access", and the row offers "Edit" again

#### Scenario: Dimension deleted
- **GIVEN** the dimensions "Liquidity" and "Region"
- **WHEN** the user deletes "Liquidity" and confirms
- **THEN** the dimensions show "Region" only, also after signing in again

#### Scenario: Dimension delete not confirmed
- **GIVEN** a dimension "Liquidity"
- **WHEN** the user asks to delete "Liquidity" and does not confirm
- **THEN** "Liquidity" remains

#### Scenario: Dimensions kept
- **GIVEN** a dimension "Liquidity" with the categories "Cash" and "Locked"
- **WHEN** the user signs in from another browser
- **THEN** the dimensions show "Liquidity" with "Cash" and "Locked"

#### Scenario: Missing name
- **WHEN** the user tries to add a dimension or a category without a name
- **THEN** nothing is added and Solvent asks for a name

#### Scenario: Name already used
- **GIVEN** a dimension "Liquidity" with the category "Cash"
- **WHEN** the user tries to add another dimension "Liquidity", or another category "Cash" to it
- **THEN** nothing is added and Solvent says the name is already used

#### Scenario: Saving fails
- **GIVEN** an open vault while the server cannot be reached
- **WHEN** the user adds a dimension
- **THEN** Solvent says it was not saved and the dimensions do not show it

### Requirement: Changing dimensions under filed holdings
Solvent SHALL treat a holding as not filed along a dimension once its category or the dimension is deleted, and MUST keep its filing in the other dimensions and its values.

#### Scenario: Category deleted
- **GIVEN** the holding "Savings" worth 1000 filed in "Cash" under "Liquidity" and in "Home" under "Region"
- **WHEN** the user deletes the category "Cash" and confirms
- **THEN** the screen of "Savings" shows no "Cash", still shows "Home", and its value is 1000

#### Scenario: Dimension deleted
- **GIVEN** the holding "Savings" worth 1000 filed in "Cash" under "Liquidity" and in "Home" under "Region"
- **WHEN** the user deletes the dimension "Liquidity" and confirms
- **THEN** the screen of "Savings" shows no "Liquidity" and no "Cash", still shows "Home", and its value is 1000

#### Scenario: Category renamed
- **GIVEN** the holding "Savings" filed in "Cash" under "Liquidity"
- **WHEN** the user renames the category "Cash" to "Instant"
- **THEN** the screen of "Savings" shows "Instant"
