# Product

Sections follow arc42. Quality requirements follow the ISO/IEC 25010 categories.

## 1. Introduction and goals

Solvent is a self-hosted net worth tracker for a small invited group. It shows each person what they own, what they owe and how the total moves over time. Each person has a vault that only they can read. Whoever runs the server cannot.

The main use is a regular full update: about once a month, the user goes through all holdings, enters the new values in a few minutes and sees how the total moved. Where uses compete, this one wins.

Solvent records what things are worth, not what happened. It has no transactions, spending, budgeting, bank connections, or share and fund prices.

### 1.1 Requirements overview

**Vault**

1. Each person has their own vault, readable only with their password and only in their own browser. Solvent tells the user when records of the vault are missing, damaged, were added or were replaced by earlier versions, and says how many. The vault opens with every record that is readable. A backup can still be restored. Bringing back a complete earlier state of the whole vault stays unnoticed.
2. Nobody can recover or reset a lost password, so Solvent asks for every new password twice.
3. The user can lock the vault at any moment. It also locks when left idle and when the page is closed or reloaded. After unlocking, the user is back where they were, unless the page was closed or reloaded.
4. The user can change their password and delete their account with everything in it. The user sees the sign-ins open on their account and ends any or all of them.

**Holdings**

5. A holding is anything the user owns or owes, measured in a currency, a metal, kept in grams or in troy ounces, or a unit they name. A debt is a holding with a negative value. A unit they named can be chosen again, and all holdings in it share one price per date.
6. The user can file holdings along dimensions they define, such as Liquidity. The holdings read like a balance sheet: assets and debts side by side, the assets grouped by any dimension, each category showing its share of all assets in percent, each holding with its worth in the main currency, and everything adding up to the net worth.
7. A holding that ends is either archived, which keeps its history and can be undone, or deleted with all of it.

**Recording**

8. The user records values by hand, for one holding or several, for today or any past date, and can correct them later. Everything recorded for one date is a recording, which the user sees in a list, opens, changes and deletes. A new recording starts from the last values. While recording all holdings, the user sees the net worth that results before saving.
9. Every value comes from the user. Solvent never estimates one or reminds them of holdings they left alone.
10. Everything converts into one main currency. The user chooses it when creating the vault, with none suggested, and it is fixed from then on.
11. Solvent proposes the market rate for the recorded date, and for a unit the user named the last price they set. The user can always enter their own.
12. A recorded value or rate never changes without the user, and never without the user seeing it.

**Net worth**

13. The main screen shows the net worth and how it changed over a period the user chooses, as an amount and as a percentage of the net worth at the start.
14. The main screen charts assets above zero, debts below zero and the net worth between them. A second chart over the same period splits the assets by any dimension and shows each debt.
15. Every value states its age, and none is flagged as too old.
16. Money is shown in whole units. The user chooses how dates and numbers are written.

**Backups**

17. The user can download the vault as one file locked with their password, and restore it into the same or a newer version.
18. Before restoring, the user sees what the backup holds compared with the vault. Restoring replaces the whole vault or changes nothing at all.

**Administration**

19. Accounts exist only by invite.
20. Administrators invite and remove people, and can end all sign-ins of an account without touching its vault. They hold no vault, cannot read one and cannot reset a password. Removing an account destroys its vault.
21. Whoever installs Solvent can create an administrator on the machine it runs on at any time.
22. Whoever runs Solvent can let it serve HTTPS itself, either with a certificate and key they provide, or with a certificate that Solvent gets from Let's Encrypt for their domain and renews by itself. Both are optional, and behind a reverse proxy Solvent works as before.

**Screens**

23. A menu leads to the screens Overview, Holdings, Over time and Settings. Overview is the main screen. It shows where the user stands, with everything else one step away.
24. The computer is the main device and the phone the second. On a computer the menu stands at the left edge, the screens use the full width, and controls are compact. Holdings and a single holding read like tables. On a touch screen controls are large.
25. On a computer, the user sees the recordings, the form and the resulting net worth at the same time while recording. Over time, Settings and adding a holding use the width of the screen.

## 2. Constraints

- **Build cadence:** nightly.
- **Stack:** Python with Flask and SQLite on the server. TypeScript with Svelte in the browser.
- **Release destination:** a container image at `ghcr.io/leandersabel/solvent`, with the tags `nightly`, `test` and `stable`.
- **Monitoring:** a daily check on GitHub that the rate sources still answer in the expected form. An installation reports nothing to anyone.
- **Platform:** installs with Docker or entirely through the TrueNAS screens, with as few settings as possible. Runs in current browsers on computers, tablets and phones.
- **Language:** English, built so that another language can be added without reworking the screens.
- **Data location:** the user's own server. The only outside contacts are the rate lookup, and only when the user records or changes something, and Let's Encrypt, and only when the operator has chosen it.
- **Budget:** free public rate sources only.

## 10. Quality requirements

**Functional suitability**

- Values MUST be kept exactly as entered, cents included.

**Performance efficiency**

- Solvent SHOULD feel fast in everyday use.

**Interaction capability**

- The look MUST be calm, light and built from shades of one dark petrol blue, with the net worth as the largest element on the main screen.
- There MUST NOT be a dark theme, animated figures, sliding elements, slogans or a welcome tour.
- Every screen MUST work end to end on a phone, and color MUST NOT be the only sign of a meaning.
- An action that destroys something MUST stand apart from everyday actions and MUST ask first.

**Reliability**

- A failed rate lookup MUST NOT stop the user from recording.

**Security**

- Solvent MUST meet OWASP ASVS 5.0.0 level 2, apart from these accepted deviations: the password is the only sign-in factor, it cannot be reset, its strength is checked only in the browser, it is not checked against lists of leaked passwords, the server's secret key comes from the environment, and logs stay on the server.
- Vault contents and passwords MUST stay unreadable to anyone holding the server, its disk or its database. An operator who changes the code Solvent serves is outside this protection.
- A locked vault MUST be unreadable in the browser, and nothing that opens a vault MUST ever be stored on the device.
- Signing in MUST NOT reveal which usernames exist.
- Solvent MUST NOT ask for an email address or phone number, send mail, record devices or store a readable IP address.
- A rate lookup MUST NOT reveal how much the user holds or which holding was updated.

## 12. Glossary

| Term | Meaning |
|---|---|
| Vault | One person's encrypted data, readable only with their password |
| Holding | Anything a person owns or owes |
| Value | What the user records for a holding on a date, in the holding's own unit |
| Rate | What one unit of a currency, metal or named unit is worth in the main currency on a date |
| Recording | Everything recorded for one date |
| Main currency | The currency everything in a vault is counted in |
| Dimension | A way of filing holdings that the user defines, with named categories |
| Net worth | Assets minus debts, in the main currency |
| Administrator | An account that manages people and holds no vault |
| Invite | A single-use link that creates an account |
