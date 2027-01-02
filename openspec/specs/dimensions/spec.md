# dimensions Specification

## Purpose

Holds the dimensions a user defines to file holdings along, and where each holding is filed.

## Requirements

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

### Requirement: Dimensions are optional
Solvent SHALL work fully without dimensions and with holdings that are not filed.

#### Scenario: No dimensions
- **GIVEN** an open vault without dimensions
- **WHEN** the user adds the holding "Savings" worth 1000 and records values
- **THEN** the net worth, the list of holdings and the recording work as usual and nothing asks for a dimension

#### Scenario: Holding left unfiled
- **GIVEN** a dimension "Liquidity" with the category "Cash" and the holdings "Savings" and "Cash box"
- **WHEN** the user files "Savings" in "Cash"
- **THEN** "Cash box" shows no filing and nothing flags it as missing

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
