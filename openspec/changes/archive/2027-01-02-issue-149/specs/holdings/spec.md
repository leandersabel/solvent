## ADDED Requirements

### Requirement: One value per date and one rate per date
A holding SHALL have one value per date, and a unit one rate per date. A value or rate that a device records for a date that another device already recorded SHALL replace it.

#### Scenario: Same date recorded on two devices
- **GIVEN** a vault open on two devices with the holding "Savings"
- **WHEN** the user records 1200 for "Savings" for today on the first device and then 1300 on the second
- **THEN** the history of "Savings" shows 1300 once for today

#### Scenario: Rate recorded on two devices
- **GIVEN** a vault in CHF open on two devices with a holding in USD
- **WHEN** the user records 100 USD for a date with the rate 0.9 on the first device and 200 USD for that date with the rate 0.8 on the second
- **THEN** the history shows one rate for that date, 0.8
