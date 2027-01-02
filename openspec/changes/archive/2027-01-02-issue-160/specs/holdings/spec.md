## MODIFIED Requirements

### Requirement: Assets grouped by a dimension
The list of holdings SHALL group the assets by a dimension the user chooses, or not at all. The first dimension SHALL be chosen at the start. Each category that contains assets SHALL have a heading with its colour, its total and its share of all assets in percent, and assets not filed along that dimension SHALL come last under "Not filed" without being flagged as missing anything. The share SHALL be measured against all assets, debts not counting, and SHALL have no decimals. A share below half a percent SHALL show as "<1%". Single holdings SHALL show no share. Without dimensions the assets SHALL be one plain list and no choice of grouping SHALL appear.

#### Scenario: Grouped at the start
- **GIVEN** the dimensions "Liquidity" with "Cash" and "Locked", and "Region" with "Home", and the assets "Savings" worth 1000 filed in "Cash" and "Pension" worth 3000 filed in "Locked"
- **WHEN** the user opens Holdings
- **THEN** the grouping is "Liquidity", and the headings "Cash" with 1000 and "Locked" with 3000 each hold their asset

#### Scenario: Another dimension chosen
- **GIVEN** the same vault, with "Savings" also filed in "Home" under "Region"
- **WHEN** the user chooses the grouping "Region"
- **THEN** the heading "Home" holds "Savings" with 1000, "Pension" is under "Not filed", and no heading "Cash" is shown

#### Scenario: No grouping
- **GIVEN** a vault with a dimension and filed assets
- **WHEN** the user chooses no grouping
- **THEN** the assets are one plain list without headings and without shares

#### Scenario: Share of the assets
- **GIVEN** the same vault as in "Grouped at the start"
- **WHEN** the user opens Holdings
- **THEN** the heading "Cash" shows 25% and the heading "Locked" shows 75%, and the holdings under them show no share

#### Scenario: Share ignores debts
- **GIVEN** the same vault with the debt "Loan" worth -2000
- **WHEN** the user opens Holdings
- **THEN** the heading "Cash" still shows 25% and the heading "Locked" 75%

#### Scenario: Not filed has a share
- **GIVEN** a dimension "Liquidity" with "Cash", the asset "Savings" worth 1000 filed in "Cash" and the asset "Car" worth 3000 not filed
- **WHEN** the user opens Holdings
- **THEN** the heading "Cash" shows 25% and the heading "Not filed" shows 75%

#### Scenario: Share without decimals
- **GIVEN** a dimension "Liquidity" with "Cash" and "Locked", and the assets "Savings" worth 1 filed in "Cash" and "Pension" worth 2 filed in "Locked"
- **WHEN** the user opens Holdings
- **THEN** the heading "Cash" shows 33% and the heading "Locked" shows 67%

#### Scenario: Share below one percent
- **GIVEN** a dimension "Liquidity" with "Cash" and "Locked", and the assets "Savings" worth 1 filed in "Cash" and "Pension" worth 1000 filed in "Locked"
- **WHEN** the user opens Holdings
- **THEN** the heading "Cash" shows "<1%"

#### Scenario: Empty categories left out
- **GIVEN** a dimension "Liquidity" with "Cash" and "Locked", and only "Savings" filed in "Cash"
- **WHEN** the user opens Holdings
- **THEN** there is no heading "Locked"

#### Scenario: Not filed last
- **GIVEN** a dimension "Liquidity" with "Cash", the asset "Savings" filed in "Cash" and the asset "Car" not filed
- **WHEN** the user opens Holdings
- **THEN** "Car" stands under the last heading "Not filed" with its total, and nothing flags it as missing anything

#### Scenario: Without dimensions
- **GIVEN** a vault without dimensions and with the asset "Savings"
- **WHEN** the user opens Holdings
- **THEN** the assets are one plain list and no choice of grouping appears

#### Scenario: Category colours
- **GIVEN** a dimension with five categories, each holding an asset
- **WHEN** the user opens Holdings
- **THEN** the headings of the first four categories show #0b3b47, #2b6b7a, #5fa3b0 and #a5d0d8 in the order of the categories, and the fifth shows one of these colours with a pattern that tells it apart from the first

#### Scenario: Not filed colour
- **GIVEN** a dimension with a category and an asset that is not filed
- **WHEN** the user opens Holdings
- **THEN** the heading "Not filed" shows #d9e3e6
