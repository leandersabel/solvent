## ADDED Requirements

### Requirement: Order of dates
Solvent SHALL let the user choose whether dates are written day-month-year, month-day-year or year-month-day, for display only. Dates SHALL be written year-month-day until the user chooses.

#### Scenario: Default order
- **GIVEN** a vault with a holding whose last value was recorded on 2026-03-07
- **WHEN** the main screen is shown
- **THEN** the date of that value reads 2026-03-07

#### Scenario: Order chosen
- **GIVEN** a vault with a holding whose last value was recorded on 2026-03-07
- **WHEN** the user chooses day-month-year
- **THEN** the date of that value reads 07.03.2026

#### Scenario: Month first
- **GIVEN** a vault with a holding whose last value was recorded on 2026-03-07
- **WHEN** the user chooses month-day-year
- **THEN** the date of that value reads 03/07/2026

#### Scenario: Day of a rate
- **GIVEN** a vault with a holding in USD and the date order day-month-year
- **WHEN** the user updates all holdings for a Saturday and the rate proposed is that of the Friday before, 2026-03-06
- **THEN** the note on the rate names the day as 06.03.2026

### Requirement: Thousands mark
Solvent SHALL let the user choose no thousands mark, an apostrophe, a comma, a point or a space, for display only. Numbers SHALL be written without a mark until the user chooses.

#### Scenario: Default mark
- **GIVEN** a vault with a holding worth 1234567
- **WHEN** the main screen is shown
- **THEN** the net worth reads 1234567

#### Scenario: Mark chosen
- **GIVEN** a vault with a holding worth 1234567 and -1500
- **WHEN** the user chooses the apostrophe
- **THEN** the net worth reads 1'233'067, the assets 1'234'567, the debts 1'500 and the holding 1'234'567

#### Scenario: Typed numbers unchanged
- **GIVEN** a vault where the user chose the comma as the thousands mark
- **WHEN** the user records the value 1234.50 for a holding and opens its history
- **THEN** the value is kept as 1234.50 and the history reads 1,235

### Requirement: Formats are kept
Solvent SHALL keep the chosen formats in the vault, so that they apply on every browser the user signs in on, and SHALL keep the old formats when saving fails.

#### Scenario: Signing in again
- **GIVEN** a vault where the user chose day-month-year and the point as thousands mark
- **WHEN** the user locks the vault and opens it again
- **THEN** dates and numbers are still written in those formats

#### Scenario: Saving fails
- **GIVEN** a vault in which the server refuses to save
- **WHEN** the user chooses another date order
- **THEN** an error is shown and dates are still written in the old order

### Requirement: Age of values
Solvent SHALL state the age of every value it shows, in days, months or years as a person would say it, and SHALL NOT flag a value as too old.

#### Scenario: Recorded today
- **GIVEN** a holding whose last value was recorded today
- **WHEN** the main screen is shown
- **THEN** the value states its age as "today"

#### Scenario: Recorded days ago
- **GIVEN** a holding whose last value was recorded 3 days ago
- **WHEN** the main screen is shown
- **THEN** the value states its age as "3 days ago"

#### Scenario: Recorded long ago
- **GIVEN** a holding whose last value was recorded 14 months ago
- **WHEN** the main screen is shown
- **THEN** the value states its age as "1 year ago" and is not marked in any way as old

#### Scenario: Values in the history
- **GIVEN** a holding with values recorded today and 40 days ago
- **WHEN** the user opens its history
- **THEN** each value states its age
