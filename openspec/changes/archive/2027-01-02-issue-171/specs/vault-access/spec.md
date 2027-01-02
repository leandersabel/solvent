## MODIFIED Requirements

### Requirement: Creating a vault
Solvent SHALL create a vault from a username, a password and a main currency. The user MUST choose the main currency; it starts on "Choose a currency". The form SHALL say below the field: "Everything is converted into this currency. It cannot be changed later." Without a choice Solvent MUST NOT create a vault, MUST ask for a currency and MUST keep the other fields as typed.

#### Scenario: Vault created
- **GIVEN** an unused invite link
- **WHEN** the person enters a free username and a strong password, chooses CHF as the main currency, confirms that a lost password cannot be recovered and submits
- **THEN** the empty vault is open and shows a net worth of 0 in CHF

#### Scenario: Username taken
- **GIVEN** an account with the username "anna" and an unused invite link
- **WHEN** the person tries to create a vault with the username "Anna"
- **THEN** Solvent says the username is taken, creates nothing and the invite link stays usable

#### Scenario: No currency preselected
- **GIVEN** an unused invite link
- **WHEN** the person opens it
- **THEN** the main currency field says "Choose a currency" and the note "Everything is converted into this currency. It cannot be changed later." is shown below it

#### Scenario: No currency chosen
- **GIVEN** an unused invite link
- **WHEN** the person enters the username "anna", a strong password twice and confirms the lost password warning, leaves the currency unchosen and submits
- **THEN** no vault is created, Solvent asks for a main currency, the username is still filled in and the invite link stays usable
