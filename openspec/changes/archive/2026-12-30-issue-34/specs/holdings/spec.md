## ADDED Requirements

### Requirement: Holdings read like a balance sheet
The list of holdings SHALL show the assets on the left and the debts on the right, each with its total, with the debts and their values carrying a minus sign. Below the debts a sum SHALL show the assets, the debts and the resulting net worth, with the net worth emphasized. Archived holdings SHALL stay folded away below the sum.

#### Scenario: Assets and debts side by side
- **GIVEN** an open vault in CHF with the holdings "Savings" worth 1000 and "Mortgage" worth -400
- **WHEN** the user opens Holdings on a computer screen
- **THEN** "Savings" stands in the assets on the left with the total 1000, and "Mortgage" in the debts to the right of it with the total -400 and the value -400

#### Scenario: Sum
- **GIVEN** an open vault in CHF with the holdings "Savings" worth 1000 and "Mortgage" worth -400
- **WHEN** the user opens Holdings
- **THEN** below the debts the sum shows assets 1000, debts -400 and the net worth 600, and the net worth is the largest figure of the sum

#### Scenario: Archived below the sum
- **GIVEN** a vault with the holding "Savings" and the archived holding "Old"
- **WHEN** the user opens Holdings
- **THEN** "Old" is folded away below the sum until the user opens the archived holdings

### Requirement: Assets grouped by a dimension
The list of holdings SHALL group the assets by a dimension the user chooses, or not at all. The first dimension SHALL be chosen at the start. Each category that contains assets SHALL have a heading with its colour and its total, and assets not filed along that dimension SHALL come last under "Not filed" without being flagged as missing anything. Without dimensions the assets SHALL be one plain list and no choice of grouping SHALL appear.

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
- **THEN** the assets are one plain list without headings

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

### Requirement: Value in the main currency
Each holding in the list SHALL show its value in the main currency, converted as in the net worth, and a holding in another unit SHALL also show its value in that unit below. Each holding SHALL still state the date and the age of its value.

#### Scenario: Holding in the main currency
- **GIVEN** an open vault in CHF with the holding "Savings" worth 1000 for today
- **WHEN** the user opens Holdings
- **THEN** the row of "Savings" shows 1000 and today as its date with its age, and no second value

#### Scenario: Holding in another unit
- **GIVEN** an open vault in CHF with the holding "Dollars" worth 100 USD at the rate 0.9
- **WHEN** the user opens Holdings
- **THEN** the row of "Dollars" shows 90 and below it 100 USD

#### Scenario: Debt in another unit
- **GIVEN** an open vault in CHF with the holding "Loan" worth -100 USD at the rate 0.9
- **WHEN** the user opens Holdings
- **THEN** "Loan" stands in the debts with the value -90 and below it -100 USD

#### Scenario: Totals count the converted values
- **GIVEN** an open vault in CHF with the holdings "Dollars" worth 100 USD at the rate 0.9 and "Savings" worth 1000
- **WHEN** the user opens Holdings
- **THEN** the total of the assets is 1090
