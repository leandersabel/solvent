## MODIFIED Requirements

### Requirement: Over time
Over time SHALL hold the choice of period, the net worth at the start and at the end, each with its date, the change, the choice between the chart of assets and debts and the chart of the net worth alone, the choice of a split by a dimension, the chart, and the numbers of the chart as a table that is folded away until the user opens it.

#### Scenario: Content of Over time
- **GIVEN** a vault in CHF with a holding "Savings" worth 1000 since 13 months ago and 1800 today
- **WHEN** the user opens Over time
- **THEN** it shows the choice of period, a net worth at the start of 1000 and at the end of 1800 each with its date, the change +800, the chart and a closed table that the user can open
