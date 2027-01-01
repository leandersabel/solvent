## ADDED Requirements

### Requirement: Rate lookups contact only the rate sources
Solvent MUST contact no address other than its two rate sources. A rate source that answers with a redirect MUST count as a failed source, and Solvent MUST NOT follow the redirect. A number in an answer that cannot be used as a rate MUST count as a failed source too. The rates of a source that did not fail MUST still be answered.

#### Scenario: Redirect
- **GIVEN** a rate source that answers with a redirect to another host and a signed-in user
- **WHEN** the browser asks for the rates of 2026-03-06
- **THEN** the server makes no request to the address of the redirect and answers with the rates of the other source

#### Scenario: Unusable number
- **GIVEN** a rate source that answers with the number 1e80000000 as a rate and a signed-in user
- **WHEN** the browser asks for the rates of 2026-03-06
- **THEN** the server answers 200 with the rates of the other source

### Requirement: A date is checked whole
Solvent MUST answer a request for rates with the status 400 when the date is not exactly a day written as YYYY-MM-DD, including one followed by a line break.

#### Scenario: Date with a line break
- **GIVEN** a signed-in user
- **WHEN** the browser asks for the rates of the date "2024-01-02" followed by a line break
- **THEN** the server answers 400
