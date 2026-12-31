# Spec Delta

## MODIFIED Requirements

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
