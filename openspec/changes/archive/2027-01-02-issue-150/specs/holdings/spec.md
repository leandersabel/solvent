## ADDED Requirements

### Requirement: Undoing the archiving of a holding
On the screen of an archived holding, Solvent SHALL offer "Undo archive" where "Archive" stands otherwise. Undoing SHALL make the holding active again with its whole history, counted as if it had never been archived, so its latest value applies again from its own date on, also for the time it was archived. Neither archiving nor undoing it SHALL ask for a confirmation.

#### Scenario: Archive undone
- **GIVEN** an open vault with the holdings "Savings" worth 1000 and "Cash" worth 200, and "Savings" archived
- **WHEN** the user opens "Savings" and chooses "Undo archive"
- **THEN** the net worth shows 1200, "Savings" is in the list of holdings and in a new recording, no longer among the archived holdings, and its history is unchanged

#### Scenario: Undo stands where Archive stood
- **GIVEN** an open vault with the archived holding "Old"
- **WHEN** the user opens "Old"
- **THEN** the screen shows "Undo archive" and no "Archive"

#### Scenario: Counted as never archived
- **GIVEN** a vault in CHF with the holding "Savings" worth 1000 since 13 months ago, archived 6 months ago
- **WHEN** the user undoes the archiving
- **THEN** the net worth 3 months ago is 1000 and the net worth today is 1000

#### Scenario: Recording 0 for the time in between
- **GIVEN** a vault in CHF with the holding "Savings" worth 1000 since 13 months ago, archived 6 months ago and then undone
- **WHEN** the user records 0 for "Savings" 5 months ago and 1000 for 2 months ago
- **THEN** the net worth 3 months ago is 0 and the net worth today is 1000

#### Scenario: No confirmation
- **GIVEN** an open vault with the holding "Savings"
- **WHEN** the user archives "Savings" and then undoes it
- **THEN** neither step asks for a confirmation
