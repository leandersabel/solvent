## ADDED Requirements

### Requirement: Numbers as people write them
Solvent SHALL accept a value written with a comma or a point as the decimal mark, and with apostrophes or spaces between digit groups, and MUST keep it exactly as entered.

#### Scenario: Grouped numbers with either decimal mark
- **GIVEN** a vault without holdings
- **WHEN** the user adds the holding "First" with the value "1 000,50" and the holding "Second" with the value "1'000.50"
- **THEN** both holdings are added and the net worth shows 2001
