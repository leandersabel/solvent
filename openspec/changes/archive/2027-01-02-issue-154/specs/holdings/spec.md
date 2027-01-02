## RENAMED Requirements

- FROM: `### Requirement: Gold in grams or troy ounces`
- TO: `### Requirement: Metals in grams or troy ounces`

## MODIFIED Requirements

### Requirement: Metals in grams or troy ounces
Solvent SHALL accept gold, silver, platinum and palladium each in grams or in troy ounces, offered as separate units, with the rate per gram or per troy ounce as the unit says. Solvent SHALL propose the market rate per gram or per troy ounce as the unit says.

#### Scenario: Gold in grams
- **WHEN** the user adds the holding "Coins" in gold in grams with the value 100 and the rate 70
- **THEN** the list of holdings shows "Coins" with 100 and gold in grams, and the net worth shows 7000

#### Scenario: Gold in troy ounces
- **WHEN** the user adds the holding "Bar" in gold in troy ounces with the value 2 and the rate 2000
- **THEN** the list of holdings shows "Bar" with 2 and gold in troy ounces, and the net worth shows 4000

#### Scenario: Silver in grams
- **WHEN** the user adds the holding "Bar" in silver in grams with the value 100 and the rate 0.8
- **THEN** the list of holdings shows "Bar" with 100 and silver in grams, and the net worth shows 80

#### Scenario: Platinum and palladium in grams
- **WHEN** the user adds the holding "Platinum bar" in platinum in grams with the value 10 and the rate 30, and the holding "Palladium bar" in palladium in grams with the value 10 and the rate 35
- **THEN** the list of holdings shows both in grams, and the net worth shows 650

#### Scenario: Market rate per gram
- **GIVEN** a vault in CHF, and a market rate for silver of 30 CHF per troy ounce
- **WHEN** the user starts adding a holding in silver in grams
- **THEN** the rate field shows the market rate per gram, about 0.96, and for silver in troy ounces it shows 30

#### Scenario: Existing holding keeps its unit
- **GIVEN** a vault with a holding in silver in troy ounces
- **WHEN** the user signs in again
- **THEN** the list of holdings shows that holding in troy ounces
