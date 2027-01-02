## ADDED Requirements

### Requirement: Last price of a named unit
When the user records a holding in a unit they named, Solvent SHALL fill its rate field with the latest price the user set for that unit before the date of the recording, never a later one, and SHALL show the day that price was last changed, not the day of the last recording that reused it. This SHALL hold in a new recording, in an existing recording that lacks the price, and when adding a holding in that unit. The user SHALL be able to type another price, and the net worth shown while recording SHALL count the filled-in price like a typed one. Without an earlier price, the field SHALL stay empty and Solvent SHALL ask for a price. Solvent SHALL save only the prices of units the user records a value in. Nothing SHALL flag an old price as too old.

For a currency or a metal, Solvent SHALL keep proposing the market rate. Where the lookup fails or has no rate for the date, Solvent SHALL show the last recorded rate and its day beside the empty field as a reference, and MUST NOT fill it in.

#### Scenario: Price carried into a new recording
- **GIVEN** a holding of 12 bottles of wine recorded with the price 30 on an earlier date
- **WHEN** the user starts a new recording
- **THEN** the rate field for bottles shows 30 and the date that price was set
- **AND WHEN** the user records 12 bottles without changing it
- **THEN** the history shows the price 30 for the new date

#### Scenario: Price typed instead
- **GIVEN** a holding of 12 bottles of wine recorded with the price 30 on an earlier date
- **WHEN** the user starts a new recording and records 12 bottles with the price 35
- **THEN** the history shows the price 35 for the new date

#### Scenario: Day the price was last changed
- **GIVEN** a price of 30 for bottles set 14 months ago and recorded again with 30 in each recording since
- **WHEN** the user starts a new recording
- **THEN** the rate field shows 30 and the day 14 months ago

#### Scenario: Never a later price
- **GIVEN** bottles with the price 30 on 1 March and the price 40 on 1 June
- **WHEN** the user starts a new recording for 15 April
- **THEN** the rate field shows 30

#### Scenario: No earlier price
- **GIVEN** a holding in bottles whose first value is recorded on 1 March
- **WHEN** the user starts a new recording for 1 February
- **THEN** the rate field for bottles is empty and recording bottles without a price asks for one

#### Scenario: Existing recording lacks the price
- **GIVEN** a recording with a value in CHF only and an earlier price of 30 for bottles
- **WHEN** the user adds a holding in bottles to that recording
- **THEN** the rate field for bottles shows 30

#### Scenario: Adding a holding in that unit
- **GIVEN** an earlier price of 30 for bottles
- **WHEN** the user adds a new holding in the unit "bottles"
- **THEN** the rate field shows 30 and the day it was set

#### Scenario: Net worth counts the filled-in price
- **GIVEN** an earlier price of 30 for bottles
- **WHEN** the user starts a new recording and types 12 for bottles
- **THEN** the resulting net worth counts 360 for them

#### Scenario: Only units with a value are saved
- **GIVEN** an earlier price of 30 for bottles and a holding in bottles
- **WHEN** the user starts a new recording and records only a value in CHF
- **THEN** no price for bottles is saved for that date

#### Scenario: Last rate as reference
- **GIVEN** a holding in USD recorded with the rate 0.9 on an earlier date, while the rate lookup fails
- **WHEN** the user starts a new recording
- **THEN** the rate field for USD is empty and beside it stand the rate 0.9 and the day it was set
