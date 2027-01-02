## ADDED Requirements

### Requirement: Sorting holdings
Solvent SHALL let the user sort the holdings by their own order, by name or by worth, largest first, with "Sort by" beside "Group by" on Holdings. The sort SHALL apply to Holdings and to the recording form and MUST be kept across locking and signing in from another browser. The assets, the debts and the groups SHALL stay as they are, and the sort SHALL apply within each of them. Sorting by worth SHALL use the saved values, so no row moves while the user types in a recording. The own order SHALL be the sort at the start, SHALL begin alphabetically, and a new holding SHALL join at its end.

#### Scenario: Own order at the start
- **GIVEN** an open vault where the holdings "Savings", "Brokerage" and "Cash" were added in that order
- **WHEN** the user opens Holdings
- **THEN** "Sort by" shows the own order and the assets stand in the order "Savings", "Brokerage" and "Cash"

#### Scenario: Sorted by name
- **GIVEN** an open vault with the holdings "Savings", "Brokerage" and "Cash"
- **WHEN** the user sorts by name
- **THEN** the assets stand in the order "Brokerage", "Cash" and "Savings"

#### Scenario: Sorted by worth
- **GIVEN** an open vault with the holdings "Savings" worth 1000, "Brokerage" worth 5000 and "Cash" worth 200, and the debts "Loan" worth -100 and "Mortgage" worth -500000
- **WHEN** the user sorts by worth
- **THEN** the assets stand in the order "Brokerage", "Savings" and "Cash", and the debts in the order "Mortgage" and "Loan"

#### Scenario: Sort within groups
- **GIVEN** a dimension "Liquidity" with the category "Cash", and the holdings "Savings" worth 1000 and "Brokerage" worth 5000 filed in "Cash", and "Gold" worth 100 not filed
- **WHEN** the user sorts by worth
- **THEN** the group "Cash" lists "Brokerage" before "Savings" and the group "Not filed" follows it

#### Scenario: Sort in the recording
- **GIVEN** an open vault with the holdings "Savings" worth 1000 and "Brokerage" worth 5000, sorted by worth
- **WHEN** the user starts a new recording
- **THEN** the table lists "Brokerage" before "Savings"
- **AND WHEN** the user types 9000 for "Savings"
- **THEN** the table still lists "Brokerage" before "Savings"

#### Scenario: Sort kept
- **GIVEN** an open vault with the holdings "Savings" worth 1000 and "Brokerage" worth 5000, sorted by worth
- **WHEN** the user signs in from another browser
- **THEN** "Sort by" shows worth and the assets stand in the order "Brokerage" and "Savings"

#### Scenario: New holding at the end
- **GIVEN** an open vault with the holdings "Savings" and "Brokerage", sorted by the own order
- **WHEN** the user adds the holding "Aardvark" with the value 10
- **THEN** the assets stand in the order "Savings", "Brokerage" and "Aardvark"

### Requirement: Changing the own order
Solvent SHALL offer "Change order" on Holdings only while the sort is the own order. It SHALL show the buttons "Move up" and "Move down" at every row, which move the holding one place within its assets, debts or group, and the new order MUST be kept across locking and signing in from another browser. "Move up" SHALL NOT be offered at the first row and "Move down" SHALL NOT be offered at the last row of a list.

#### Scenario: Holding moved
- **GIVEN** an open vault with the holdings "Savings" and "Brokerage" in that order, sorted by the own order
- **WHEN** the user chooses "Change order" and moves "Brokerage" up
- **THEN** the assets stand in the order "Brokerage" and "Savings"

#### Scenario: Order kept
- **GIVEN** an open vault with the holdings "Savings" and "Brokerage", with "Brokerage" moved up
- **WHEN** the user signs in from another browser
- **THEN** the assets stand in the order "Brokerage" and "Savings"

#### Scenario: Moved in the recording
- **GIVEN** an open vault with the holdings "Savings" and "Brokerage", with "Brokerage" moved up
- **WHEN** the user starts a new recording
- **THEN** the table lists "Brokerage" before "Savings"

#### Scenario: Only with the own order
- **GIVEN** an open vault with the holdings "Savings" and "Brokerage"
- **WHEN** the user sorts by name
- **THEN** "Change order" is not offered

#### Scenario: Ends cannot move further
- **GIVEN** an open vault with the holdings "Savings" and "Brokerage" in that order, sorted by the own order
- **WHEN** the user chooses "Change order"
- **THEN** "Move up" is not offered at "Savings" and "Move down" is not offered at "Brokerage"

#### Scenario: Saving fails
- **GIVEN** an open vault with the holdings "Savings" and "Brokerage" in that order, while the server cannot be reached
- **WHEN** the user chooses "Change order" and moves "Brokerage" up
- **THEN** Solvent says it was not saved and the assets stand in the order "Savings" and "Brokerage"
