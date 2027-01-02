## MODIFIED Requirements

### Requirement: Proposed rates
When the user records something, Solvent SHALL look up the market rate of the recorded date for every currency and metal in the vault, propose it in a field the user can change, and save the rate the user leaves in it. Solvent SHALL propose rates for gold, silver, platinum and palladium for every date its source has them. For a date with no market rate, Solvent SHALL say that no market rate exists for that date, and MUST NOT say that the lookup failed.

#### Scenario: Rates proposed
- **GIVEN** a vault in CHF with holdings in USD and in gold in grams, and market rates for the dates
- **WHEN** the user starts a new recording
- **THEN** a rate field for USD and one for gold in grams each show the market rate of the date

#### Scenario: Rate changed
- **GIVEN** a proposed market rate of 0.9 for USD
- **WHEN** the user changes it to 0.85 and records 100 USD
- **THEN** the holding counts 85 in the main currency and the history shows the rate 0.85

#### Scenario: Date changed
- **GIVEN** the form of a new recording is open with market rates for today
- **WHEN** the user changes the date to one three years ago
- **THEN** the rate fields show the market rates of that date

#### Scenario: No rate for the main currency or a named unit
- **GIVEN** a vault with holdings in the main currency and in a named unit
- **WHEN** the user starts a new recording
- **THEN** no market rate is proposed for either

#### Scenario: Lookup fails
- **GIVEN** a vault with a holding in USD while the rate lookup fails
- **WHEN** the user records 100 USD with the rate 0.9
- **THEN** Solvent says the rates could not be looked up, and the value is recorded with the rate 0.9

#### Scenario: Metal before March 2024
- **GIVEN** a vault in CHF with a holding in gold in grams, and market rates for a date before 2 March 2024 that include gold
- **WHEN** the user starts a new recording for that date
- **THEN** the rate field for gold in grams shows the market rate of that date

#### Scenario: No market rate for the date
- **GIVEN** a vault in CHF with a holding in gold in grams, and no market rate for a date in 1980
- **WHEN** the user starts a new recording for that date
- **THEN** Solvent says that no market rate exists for that date, does not say the lookup failed, and the rate field stays empty
