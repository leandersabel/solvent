## RENAMED Requirements

- FROM: `### Requirement: Order of dates`
- TO: `### Requirement: Format of dates`

## MODIFIED Requirements

### Requirement: Format of dates
Solvent SHALL let the user choose how dates are written from five formats, each shown in Settings as an example date: 31.12.2026, 31/12/2026, 12/31/2026, 2026-12-31 and 31 Dec 2026, for display and typing only. Dates SHALL be written 2026-12-31 until the user chooses. Every date field SHALL show and accept dates in the chosen format.

#### Scenario: Default format
- **GIVEN** a vault with a holding whose last value was recorded on 2026-03-07
- **WHEN** the main screen is shown
- **THEN** the date of that value reads 2026-03-07

#### Scenario: Format chosen
- **GIVEN** a vault with a holding whose last value was recorded on 2026-03-07
- **WHEN** the user chooses 07.03.2026 in Settings
- **THEN** the date of that value reads 07.03.2026

#### Scenario: Month first
- **GIVEN** a vault with a holding whose last value was recorded on 2026-03-07
- **WHEN** the user chooses 03/07/2026 in Settings
- **THEN** the date of that value reads 03/07/2026

#### Scenario: Slashes with day first
- **GIVEN** a vault with a holding whose last value was recorded on 2026-03-07
- **WHEN** the user chooses 07/03/2026 in Settings
- **THEN** the date of that value reads 07/03/2026

#### Scenario: Month as a word
- **GIVEN** a vault with a holding whose last value was recorded on 2026-03-07
- **WHEN** the user chooses 07 Mar 2026 in Settings
- **THEN** the date of that value reads 07 Mar 2026

#### Scenario: Formats shown as examples
- **GIVEN** an open vault
- **WHEN** the user opens the date formats in Settings
- **THEN** the five choices read as example dates and none is described with words such as "Day-month-year"

#### Scenario: Day of a rate
- **GIVEN** a vault with a holding in USD and the date format 31.12.2026
- **WHEN** the user updates all holdings for a Saturday and the rate proposed is that of the Friday before, 2026-03-06
- **THEN** the note on the rate names the day as 06.03.2026

#### Scenario: Date field shows the format
- **GIVEN** a vault with the date format 12/31/2026 and a browser in German
- **WHEN** the user opens the form to add a holding
- **THEN** the date field shows today in the form 12/31/2026

#### Scenario: Date field in the update
- **GIVEN** a vault with the date format 31.12.2026
- **WHEN** the user starts updating all holdings
- **THEN** the date field shows today as 31.12.2026

#### Scenario: Date field in the custom range
- **GIVEN** a vault with the date format 31 Dec 2026
- **WHEN** the user chooses a custom range
- **THEN** the start and end fields show their dates in the form 31 Dec 2026

#### Scenario: Typing without leading zeros
- **GIVEN** a vault with the date format 31.12.2026
- **WHEN** the user types 7.3.2026 into a date field
- **THEN** the date 2026-03-07 is used and the field reads 07.03.2026

#### Scenario: Typing a month as a number
- **GIVEN** a vault with the date format 31 Dec 2026
- **WHEN** the user types 7 3 2026 into a date field
- **THEN** the date 2026-03-07 is used and the field reads 07 Mar 2026

#### Scenario: Date that cannot be read
- **GIVEN** a vault with the date format 31.12.2026
- **WHEN** the user types 2026-03-07 into the date field for adding a holding and saves
- **THEN** a message shows the expected format 31.12.2026 and no value is recorded

#### Scenario: Picking from the calendar
- **GIVEN** a vault with the date format 31.12.2026
- **WHEN** the user opens the calendar of a date field and picks the 7th of the shown month
- **THEN** the field shows that day in the form 31.12.2026

#### Scenario: Calendar starts on Monday
- **GIVEN** an open calendar of a date field
- **WHEN** it is shown
- **THEN** its first weekday column is Monday

#### Scenario: No days after today
- **GIVEN** an open calendar of a date field
- **WHEN** the user looks at the days after today
- **THEN** they cannot be picked

#### Scenario: Keyboard only
- **GIVEN** a date field
- **WHEN** the user types a date and moves on with the keyboard alone, or opens the calendar and picks a day with the keyboard alone
- **THEN** the date is used

#### Scenario: Phone width
- **GIVEN** a screen at phone width
- **WHEN** the user types or picks a date
- **THEN** the field and the calendar fit the screen and the date is used

#### Scenario: Stored as year-month-day
- **GIVEN** a vault with the date format 12/31/2026
- **WHEN** the user records a value on 12/31/2026 and exports a backup
- **THEN** the backup lists the date as 2026-12-31

#### Scenario: Old vault keeps its format
- **GIVEN** a backup from a vault that used day-month-year
- **WHEN** the user restores it
- **THEN** dates are written as 31.12.2026

#### Scenario: Old month-first vault keeps its format
- **GIVEN** a backup from a vault that used month-day-year
- **WHEN** the user restores it
- **THEN** dates are written as 12/31/2026

#### Scenario: Old year-first vault keeps its format
- **GIVEN** a backup from a vault that used year-month-day
- **WHEN** the user restores it
- **THEN** dates are written as 2026-12-31

### Requirement: Formats are kept
Solvent SHALL keep the chosen formats in the vault, so that they apply on every browser the user signs in on, and SHALL keep the old formats when saving fails.

#### Scenario: Signing in again
- **GIVEN** a vault where the user chose 31.12.2026 and the point as thousands mark
- **WHEN** the user locks the vault and opens it again
- **THEN** dates and numbers are still written in those formats

#### Scenario: Saving fails
- **GIVEN** a vault in which the server refuses to save
- **WHEN** the user chooses another date format
- **THEN** an error is shown and dates are still written in the old format

### Requirement: Choice of period
The main screen and Over time SHALL let the user choose the period as the last 12 months, the last 5 years, everything or a custom range with a start and an end date. The period SHALL be the last 12 months until the user chooses another, and SHALL state the dates it covers.

#### Scenario: Default period
- **GIVEN** a vault in CHF with a holding "Savings" worth 1000 since 13 months ago and 1800 since today
- **WHEN** the main screen is shown
- **THEN** the period is the last 12 months and the change reads +800 CHF

#### Scenario: Longer period
- **GIVEN** a vault in CHF with a holding "Savings" worth 500 since 3 years ago, 1000 since 13 months ago and 1800 since today
- **WHEN** the user chooses 5 years
- **THEN** the change reads +1300 CHF

#### Scenario: Everything
- **GIVEN** a vault in CHF with a holding "Savings" worth 500 since 7 years ago and 1800 since today
- **WHEN** the user chooses everything
- **THEN** the change reads +1300 CHF and the period starts on the day of the first value

#### Scenario: Custom range
- **GIVEN** a vault in CHF with a holding "Savings" worth 500 since 3 years ago, 1000 since 2 years ago and 1800 since today
- **WHEN** the user chooses a custom range from 30 months ago to 6 months ago
- **THEN** the change reads +500 CHF and the net worth still shows 1800

#### Scenario: Dates of the period
- **GIVEN** a vault with the date format 31.12.2026
- **WHEN** the main screen is shown
- **THEN** the period is written with its start and end date in that format
