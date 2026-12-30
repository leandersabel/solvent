## MODIFIED Requirements

### Requirement: Holdings screen
Holdings SHALL hold the list of holdings as a balance sheet, the choice of the dimension that groups the assets, "Add holding", "Update all holdings" and the archived holdings, which SHALL be folded away below the sum until the user opens them.

#### Scenario: Content of Holdings
- **GIVEN** a vault with the holding "Savings" and the archived holding "Old"
- **WHEN** the user opens Holdings
- **THEN** it lists "Savings", offers "Add holding" and "Update all holdings", and does not show "Old" until the user opens the archived holdings
