# vault-access Specification

## Purpose

Lets an invited person create a vault that only their password opens, and keeps its contents unreadable to everyone else, the server included.

## Requirements

### Requirement: Accounts need an invite
Solvent SHALL create an account only through an invite link that has not been used or expired. Whoever runs the server creates an invite link on that machine.

#### Scenario: Valid invite
- **GIVEN** an unused invite link
- **WHEN** a person opens it
- **THEN** Solvent offers to create a vault

#### Scenario: Used invite
- **GIVEN** an invite link that already created an account
- **WHEN** a person opens it
- **THEN** Solvent says the link is not valid and offers no way to create a vault

#### Scenario: Expired invite
- **GIVEN** an invite link past its expiry
- **WHEN** a person opens it
- **THEN** Solvent says the link is not valid and offers no way to create a vault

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

### Requirement: Lost password warning
Solvent MUST NOT create a vault until the user confirms that nobody can recover a lost password.

#### Scenario: Not confirmed
- **GIVEN** a completed form for a new vault without the confirmation
- **WHEN** the person submits it
- **THEN** no vault is created and Solvent asks for the confirmation

### Requirement: Password strength
Solvent MUST refuse a new password that is shorter than 12 characters or easy to guess, and SHALL NOT demand particular kinds of characters. A password is easy to guess when it is built from common English or German words, the username, or the words "solvent", "net worth", "vault" and "truenas".

#### Scenario: Short password
- **WHEN** a person tries to create a vault with an 11 character password
- **THEN** no vault is created and Solvent says the password is too short

#### Scenario: Guessable password
- **WHEN** a person tries to create a vault with the password "passwordpassword"
- **THEN** no vault is created and Solvent says the password is too easy to guess

#### Scenario: German words
- **WHEN** a person tries to create a vault with the password "versicherung2024"
- **THEN** no vault is created and Solvent says the password is too easy to guess

#### Scenario: Username as password
- **WHEN** a person tries to create a vault with a username of at least 12 characters and the same text as password
- **THEN** no vault is created and Solvent says the password is too easy to guess

#### Scenario: Words of the product
- **WHEN** a person tries to create a vault with the password "solventvaulttruenas"
- **THEN** no vault is created and Solvent says the password is too easy to guess

#### Scenario: Long phrase in lower case
- **WHEN** a person creates a vault with the password "copper lantern drifts past seven quiet harbors"
- **THEN** the vault is created

### Requirement: Opening a vault
Solvent SHALL open a vault with its username and password, however the device writes the characters of the password.

#### Scenario: Correct password
- **GIVEN** a locked vault that holds a holding
- **WHEN** the user signs in with the right username and password
- **THEN** the vault is open and shows that holding

#### Scenario: Wrong password and unknown username
- **GIVEN** an account with the username "anna"
- **WHEN** someone signs in as "anna" with a wrong password, and then with a username that does not exist
- **THEN** both attempts show the same message, and the server's answers have the same status and the same fields

#### Scenario: Umlaut written in another form
- **GIVEN** a vault created with a password whose "ü" is written as "u" and a separate mark
- **WHEN** the user signs in with the same password whose "ü" is one character
- **THEN** the vault is open

### Requirement: Limited sign-in attempts
Solvent SHALL refuse sign-in for a username after 10 wrong passwords within 15 minutes, until the oldest of them is older than 15 minutes, and for 15 minutes after 20 wrong passwords within 60 minutes. An attempt during a refusal MUST NOT extend it.

#### Scenario: Too many wrong passwords
- **GIVEN** an account with the username "anna"
- **WHEN** someone signs in as "anna" with a wrong password 10 times and then with the right password
- **THEN** the server refuses the last attempt with the status 429 and no session starts

#### Scenario: Refusal ends when the oldest wrong password is 15 minutes old
- **GIVEN** an account with the username "anna" and 10 wrong passwords, the oldest of them 15 minutes and 1 second ago
- **WHEN** someone signs in as "anna" with the right password
- **THEN** the sign-in succeeds

#### Scenario: Twenty wrong passwords within an hour
- **GIVEN** an account with the username "anna" and 20 wrong passwords within the last 60 minutes, the newest of them just now
- **WHEN** someone signs in as "anna" with the right password 14 minutes later, and again 16 minutes later
- **THEN** the first attempt is refused with the status 429 and the second one succeeds

#### Scenario: Attempts during a refusal
- **GIVEN** an account with the username "anna" refused after 10 wrong passwords
- **WHEN** someone keeps signing in as "anna" during the refusal
- **THEN** the refusal ends at the same moment as it would have without those attempts

### Requirement: Locking a vault
Solvent SHALL let the user lock an open vault at any moment.

#### Scenario: Lock
- **GIVEN** an open vault with a holding
- **WHEN** the user locks it
- **THEN** the sign-in screen appears and the page contains no holding name or value

#### Scenario: Reload
- **GIVEN** an open vault
- **WHEN** the user reloads the page
- **THEN** Solvent asks for the password again

#### Scenario: Locking without a connection
- **GIVEN** an open vault and a browser without a connection
- **WHEN** the user locks the vault and the connection comes back
- **THEN** the sign-in on the server has ended and the server refuses a request for the vault's records with the status 401

#### Scenario: Opening fails after the password was accepted
- **GIVEN** a locked vault and a connection over which the vault's records cannot be fetched
- **WHEN** the user signs in with the right password
- **THEN** the vault does not open, and the sign-in on the server has ended

#### Scenario: The sign-in ended on the server
- **GIVEN** an open vault with a holding whose sign-in the server has ended
- **WHEN** the user records a value and the server answers with the status 401
- **THEN** the sign-in screen appears and the page contains no holding name or value

#### Scenario: Locking one tab locks the others
- **GIVEN** the same vault open in two tabs of one browser
- **WHEN** the user locks it in the first tab
- **THEN** the second tab shows the sign-in screen without further use, and its page contains no holding name or value

#### Scenario: Closing one tab locks the others
- **GIVEN** the same vault open in two tabs of one browser
- **WHEN** the user closes the first tab
- **THEN** the second tab shows the sign-in screen without further use, and its page contains no holding name or value

### Requirement: Nothing on the device opens a vault
Solvent MUST NOT store a password, a key or readable vault contents on the device.

#### Scenario: Browser storage
- **GIVEN** an open vault with a holding
- **WHEN** the browser's local storage, session storage, databases and caches are inspected
- **THEN** they hold no password, no key, no holding name and no value

### Requirement: The server cannot read a vault
The password and readable vault contents MUST NOT leave the browser.

#### Scenario: Requests
- **WHEN** a user creates a vault, adds the holding "Zurich savings" worth 98765.43 and signs in again
- **THEN** no request the browser sends contains the password, "Zurich savings" or "98765.43"

#### Scenario: Database
- **GIVEN** a vault with the holding "Zurich savings" worth 98765.43
- **WHEN** the server's database files are searched
- **THEN** they do not contain the password, "Zurich savings" or "98765.43"

### Requirement: Vaults are separate
Solvent MUST NOT give one account the stored data of another, not even encrypted. Solvent MUST NOT let a request change or read an account other than the vault the browser tab has open, even when another account signed in in the same browser since. Such a tab MUST lock.

#### Scenario: Two accounts
- **GIVEN** two accounts, one of which has a holding
- **WHEN** the other one signs in
- **THEN** its vault is empty and the server sends it no records

#### Scenario: Another account signed in in the same browser
- **GIVEN** the vault of the first account open in one tab, and the second account signed in in another tab of the same browser
- **WHEN** the user records a value in the first tab
- **THEN** the server refuses it, the first tab locks, and the second account's vault opens with its own records unchanged

### Requirement: Size limits
Solvent MUST refuse a stored record larger than 64 KiB, and MUST refuse a new record once an account holds 50,000 records or 32 MiB of record data. It MUST also refuse a change to a stored record that makes the account's record data larger than 32 MiB. A refusal SHALL leave the stored vault unchanged.

#### Scenario: Record too large
- **GIVEN** a signed-in account
- **WHEN** the browser sends a record of more than 64 KiB
- **THEN** the server refuses it and the account's records are unchanged

#### Scenario: Account full
- **GIVEN** a signed-in account that holds 32 MiB of record data
- **WHEN** the browser sends one more new record
- **THEN** the server refuses it with the status 413 and the account's records are unchanged

#### Scenario: Too many records
- **GIVEN** a signed-in account that holds 50,000 records
- **WHEN** the browser sends one more new record
- **THEN** the server refuses it with the status 413 and the account's records are unchanged

#### Scenario: Malformed request that fails halfway
- **GIVEN** a signed-in account
- **WHEN** the browser sends a record whose version no database can store, and then a valid record
- **THEN** the server refuses the first, accepts the second, and the account holds only the second

#### Scenario: Changing a record in a full account
- **GIVEN** a signed-in account that holds 50,000 records
- **WHEN** the browser sends a newer version of a record it already holds
- **THEN** the server accepts it

#### Scenario: Growing a record beyond the size
- **GIVEN** a signed-in account that holds 32 MiB of record data
- **WHEN** the browser sends a newer version of a record it already holds that is larger than the stored one
- **THEN** the server refuses it with the status 413 and the stored record is unchanged

#### Scenario: Shrinking a record in a full account
- **GIVEN** a signed-in account that holds 32 MiB of record data
- **WHEN** the browser sends a newer version of a record it already holds that is smaller than the stored one
- **THEN** the server accepts it

### Requirement: A sign-in lasts 12 hours
Solvent SHALL end a sign-in 12 hours after it began, and the user MUST sign in again to go on.

#### Scenario: Within 12 hours
- **GIVEN** a person who signed in 11 hours ago
- **WHEN** their browser asks for the vault's records
- **THEN** the server sends them

#### Scenario: After 12 hours
- **GIVEN** a person who signed in 12 hours ago
- **WHEN** their browser asks for the vault's records
- **THEN** the server refuses with the status 401 and sends no record

### Requirement: No client address in logs
Solvent MUST NOT write a client's address to any log, however the server is started.

#### Scenario: Built-in server
- **GIVEN** the server started with `solvent serve`
- **WHEN** a client sends requests, including a failed sign-in
- **THEN** nothing the server writes to its output or logs contains the client's address

#### Scenario: Container server
- **GIVEN** the server started as the container image starts it
- **WHEN** a client sends requests, including a failed sign-in
- **THEN** nothing the server writes to its output or logs contains the client's address

### Requirement: Changes come from Solvent's own page
Solvent MUST refuse a request that changes data unless it carries the header `X-Solvent-Request: 1`, so that another site cannot make a browser change a vault.

#### Scenario: Request without the header
- **GIVEN** a signed-in account
- **WHEN** a request that changes data arrives without the header `X-Solvent-Request: 1`
- **THEN** the server refuses it with the status 403 and the account's records are unchanged

### Requirement: Safe response headers
Solvent SHALL send every response, including one the built-in server writes itself such as 400 and 431, with a content security policy that allows no inline script and no framing, a strict transport security header that includes subdomains, `X-Content-Type-Options: nosniff` and `Referrer-Policy: no-referrer`. It SHALL allow no other site to read its responses, and its main page and every answer of the API MUST NOT be cached.

#### Scenario: Main page
- **WHEN** a browser requests the main page
- **THEN** the response carries the four headers, the transport security header includes `includeSubDomains`, caching is forbidden and there is no `Access-Control-Allow-Origin` header

#### Scenario: Answer written by the server itself
- **WHEN** a client sends a request that the built-in server refuses before Solvent sees it, such as a request with headers too large for the status 431
- **THEN** the response carries the four headers

### Requirement: Older record versions are refused
Solvent MUST refuse a record whose version is not newer than the stored one, so that an outdated browser tab cannot overwrite newer data.

#### Scenario: Same version sent again
- **GIVEN** a signed-in account that holds a record in version 1
- **WHEN** the browser sends that record again in version 1 with other contents
- **THEN** the server refuses it with the status 409 and the stored record is unchanged

### Requirement: Retry hint
Solvent SHALL tell a refused sign-in how many seconds remain until it can be tried again, which is never more than 15 minutes.

#### Scenario: Refused after too many wrong passwords
- **GIVEN** an account with the username "anna" and 10 wrong passwords within 15 minutes
- **WHEN** someone signs in as "anna" again
- **THEN** the refusal has the status 429 and a `Retry-After` header of at most 900 and more than 800 seconds

#### Scenario: Refused connection
- **GIVEN** a connection that has just entered 30 wrong passwords
- **WHEN** it signs in again
- **THEN** the refusal has the status 429 and a `Retry-After` header of at most 900 and more than 800 seconds

### Requirement: Limited sign-in attempts per connection
Solvent SHALL refuse every sign-in from a connection for 15 minutes after 30 wrong passwords from it within 15 minutes, whichever usernames they named.

#### Scenario: Many usernames from one connection
- **GIVEN** a connection that has entered 30 wrong passwords within 15 minutes for different usernames
- **WHEN** it signs in with the right username and password
- **THEN** the server refuses it with the status 429 and no session starts

#### Scenario: Another connection
- **GIVEN** a connection that is refused after 30 wrong passwords
- **WHEN** a different connection signs in with the right username and password
- **THEN** the sign-in succeeds

#### Scenario: Refusal ends after 15 minutes
- **GIVEN** a connection that was refused 15 minutes and 1 second ago after 30 wrong passwords
- **WHEN** it signs in with the right username and password
- **THEN** the sign-in succeeds

### Requirement: Refusals reveal nothing
Solvent MUST NOT show through a sign-in answer whether a username exists, before, during or after a refusal.

#### Scenario: Refusal of an existing and of an unknown username
- **GIVEN** an account with the username "anna"
- **WHEN** someone enters a wrong password 10 times for "anna" and 10 times for a username that does not exist, and then tries both again
- **THEN** both are refused with the same status, the same fields and the same message, and a `Retry-After` header of the same size

### Requirement: Account creation reveals no usernames without an invite
Solvent MUST refuse an invalid invite before it looks at the username, so that someone without a valid invite cannot learn which usernames exist.

#### Scenario: Invalid invite with an existing and with a free username
- **GIVEN** an account with the username "anna" and no valid invite
- **WHEN** someone creates an account with an invalid invite once as "anna" and once as "ghost"
- **THEN** both are refused with the same status, the same fields and the same message

### Requirement: Salt request stays out of the address
Solvent SHALL take the username for a salt request in the body of the request, so that it appears in no address.

#### Scenario: Salt requested by address
- **GIVEN** an account with the username "anna"
- **WHEN** someone asks for the salt of "anna" with the username in the address of a GET request
- **THEN** the server does not answer with a salt

### Requirement: Only wrong passwords count
Solvent SHALL count only a wrong password toward a limit. A refused or malformed sign-in MUST NOT count.

#### Scenario: Malformed sign-ins
- **WHEN** someone sends 30 sign-ins without a password or with a malformed one, and then signs in with the right username and password
- **THEN** the sign-in succeeds

### Requirement: Connections are told apart without a readable address
Solvent MUST NOT store a readable client address. It SHALL use the address of the connection itself, or, when the operator declares N trusted proxies and their addresses and the connection comes from one of them, the Nth entry from the right of `X-Forwarded-For`, and no other forwarded header. Addresses of one IPv6 /64 network SHALL count as one connection, and an IPv4 address written as IPv6 as the IPv4 address.

#### Scenario: Database holds no address
- **WHEN** someone enters a wrong password
- **THEN** the server's database files do not contain the client's address in any readable form

#### Scenario: Trusted proxy
- **GIVEN** the server told to trust 1 proxy at 127.0.0.1 and a connection from it, refused after 30 wrong passwords
- **WHEN** a sign-in arrives from that connection with an `X-Forwarded-For` header of "203.0.113.9, 198.51.100.4", and another one with "203.0.113.9, 198.51.100.5"
- **THEN** the first is refused and the second is not, because the last entry counts

#### Scenario: Forwarded header ignored without a trusted proxy
- **GIVEN** the server told to trust no proxy and a connection refused after 30 wrong passwords
- **WHEN** a sign-in arrives from that connection with an `X-Forwarded-For` header of another address
- **THEN** it is refused

#### Scenario: Same IPv6 network
- **GIVEN** the server told to trust 1 proxy at 127.0.0.1 and the address 2001:db8:1:2::1 refused after 30 wrong passwords
- **WHEN** a sign-in arrives from 2001:db8:1:2:ffff::9, and another one from 2001:db8:1:3::1
- **THEN** the first is refused and the second is not

#### Scenario: IPv4 written as IPv6
- **GIVEN** the server told to trust 1 proxy at 127.0.0.1 and the address 203.0.113.9 refused after 30 wrong passwords
- **WHEN** a sign-in arrives from ::ffff:203.0.113.9
- **THEN** it is refused

#### Scenario: Forwarded header from a connection that is not a trusted proxy
- **GIVEN** the server told to trust 1 proxy at 192.0.2.1, and a connection from another address refused after 30 wrong passwords
- **WHEN** a sign-in arrives from that connection with an `X-Forwarded-For` header of another address
- **THEN** it is refused

#### Scenario: Forwarded address cannot be chosen by a direct client
- **GIVEN** the server told to trust 1 proxy at 192.0.2.1
- **WHEN** a direct connection enters 30 wrong passwords, each with a different `X-Forwarded-For` address
- **THEN** its next sign-in with the right password is refused with the status 429

### Requirement: Traces of failed attempts are deleted
Solvent MUST delete the trace of a failed sign-in attempt from its database once the last limit that needs it has passed.

#### Scenario: Limits passed
- **GIVEN** a wrong password entered 61 minutes ago
- **WHEN** 30 seconds have passed
- **THEN** the database holds no trace of that attempt, of its username or of its connection

#### Scenario: Limit still running
- **GIVEN** a wrong password entered 30 minutes ago
- **WHEN** 30 seconds have passed
- **THEN** that attempt still counts toward the limit per username

### Requirement: A refusal is logged
Solvent SHALL write one warning to its log when a username or a connection becomes refused. It names the kind of limit and, for a username, the name, and no address.

#### Scenario: Username locked
- **WHEN** someone enters a wrong password 10 times for "anna"
- **THEN** the log holds exactly one warning that names a username limit and "anna"

#### Scenario: Connection locked
- **WHEN** a connection enters 30 wrong passwords
- **THEN** the log holds exactly one warning that names a connection limit, and it contains no address

### Requirement: Limits are operator settings
Solvent SHALL read every number of these limits from the operator's settings, with the values named above as defaults.

#### Scenario: Setting changed
- **GIVEN** the server started with the limit per username set to 3
- **WHEN** someone enters a wrong password 3 times for an account and then the right one
- **THEN** the server refuses the last attempt with the status 429

### Requirement: An idle vault locks
Solvent SHALL lock an open vault after 5 minutes without use, measured by the clock of the computer so that time the computer spends asleep counts, and MUST NOT offer a way to switch this off. Typing, clicking, touching and scrolling count as use.

#### Scenario: Left idle
- **GIVEN** an open vault with a holding
- **WHEN** 5 minutes pass without any use
- **THEN** the sign-in screen appears and the page contains no holding name or value

#### Scenario: Computer asleep
- **GIVEN** an open vault with a holding
- **WHEN** the clock of the computer jumps ahead by 8 hours and a minute passes
- **THEN** the sign-in screen appears and the page contains no holding name or value

#### Scenario: First use after sleep
- **GIVEN** an open vault with a holding
- **WHEN** the clock of the computer jumps ahead by 8 hours and the user clicks in the page
- **THEN** the sign-in screen appears and the page contains no holding name or value

#### Scenario: Use keeps it open
- **GIVEN** an open vault
- **WHEN** the user types into a field every minute for 7 minutes
- **THEN** the vault is still open

#### Scenario: No way to switch it off
- **GIVEN** an open vault
- **WHEN** the user looks through every screen
- **THEN** none offers a setting for the idle lock

### Requirement: Leaving the page locks
Solvent SHALL lock an open vault when the page is closed or left.

#### Scenario: Leaving and coming back
- **GIVEN** an open vault with a holding
- **WHEN** the user opens another address in the same tab and then returns with the back button
- **THEN** Solvent asks for the password and the page contains no holding name or value

### Requirement: Nothing of a visit is left behind
Solvent MUST NOT leave a password typed for a backup in its field after the user leaves Settings, and MUST NOT leave an invite link in the browser's history once the page has opened it.

#### Scenario: Backup password cleared
- **GIVEN** an open vault and a password typed into "Backup password" in Settings
- **WHEN** the user leaves Settings and returns
- **THEN** "Backup password" is empty

#### Scenario: Invite link not kept
- **GIVEN** an unused invite link
- **WHEN** a person opens it, the offer to create a vault appears, and the person goes to another address and back
- **THEN** no address in the tab's history holds the invite link's token

### Requirement: Unsaved input survives a lock
Solvent SHALL keep unsaved form input through a lock, MUST keep it unreadable while the vault is locked, and SHALL restore it when the same vault is opened again in the same page.

#### Scenario: Input restored
- **GIVEN** an open vault with the holding form filled in with the name "Car loan" and the value "-4200" but not saved
- **WHEN** the vault locks and the user opens the same vault again
- **THEN** the holding form is shown and holds "Car loan" and "-4200" again

#### Scenario: Input unreadable while locked
- **GIVEN** an open vault with the holding form filled in with the name "Car loan" and the value "-4200" but not saved
- **WHEN** the vault locks
- **THEN** the page, its form fields and the browser's storage do not contain "Car loan" or "-4200"

#### Scenario: Recording input restored
- **GIVEN** an open vault with the holding "Zurich savings", and the user has chosen "Record values" and typed 5000 in the value field of "Zurich savings" without saving
- **WHEN** the vault locks and the user opens the same vault again
- **THEN** the recording is shown and the value field of "Zurich savings" holds 5000

#### Scenario: Recording input unreadable while locked
- **GIVEN** an open vault with the holding "Zurich savings", and the user has chosen "Record values" and typed 7318 in the value field of "Zurich savings" without saving
- **WHEN** the vault locks
- **THEN** the page, its form fields and the browser's storage do not contain "7318"

#### Scenario: Another vault
- **GIVEN** two accounts and an unsaved form of the first, locked
- **WHEN** the user opens the second vault
- **THEN** Overview is shown and the form is empty

### Requirement: The screen survives a lock
After unlocking, Solvent SHALL show the screen the user left, with the holding or recording open on it. It SHALL open Overview after a reload and when another account signs in, and Holdings or a new recording if the open one no longer exists. While locked, the page MUST NOT reveal which holding or recording was open. Solvent MUST NOT keep a password typed in Settings.

#### Scenario: Screen returned
- **GIVEN** an open vault and the user on Settings
- **WHEN** the user locks the vault and opens it again
- **THEN** Settings is shown

#### Scenario: Holding returned
- **GIVEN** an open vault with the holdings "Zurich savings" and "Brokerage" and the user on the screen of "Brokerage"
- **WHEN** the vault locks and the user opens it again
- **THEN** the screen of "Brokerage" is shown

#### Scenario: Recording returned without input
- **GIVEN** an open vault with a recording of an earlier date, open on the recording screen, with nothing changed
- **WHEN** the vault locks and the user opens it again
- **THEN** that recording is shown

#### Scenario: Locked by the user
- **GIVEN** an open vault and the user on Over time
- **WHEN** the user chooses "Lock" and opens the vault again
- **THEN** Over time is shown

#### Scenario: Page reloaded
- **GIVEN** an open vault and the user on Settings
- **WHEN** the user reloads the page and opens the vault again
- **THEN** Overview is shown

#### Scenario: Holding gone
- **GIVEN** an open vault with the holding "Brokerage" open on its screen, locked, and "Brokerage" deleted in another browser
- **WHEN** the user opens the vault again
- **THEN** Holdings is shown

#### Scenario: Recording gone
- **GIVEN** an open vault with an existing recording open, locked, and that recording deleted in another browser
- **WHEN** the user opens the vault again
- **THEN** a new recording is shown

#### Scenario: Holding unreadable while locked
- **GIVEN** an open vault with the holding "Brokerage" open on its screen
- **WHEN** the vault locks
- **THEN** the page, its address and the browser's storage do not contain "Brokerage"

#### Scenario: Password not kept
- **GIVEN** an open vault and the text "correct horse battery" typed into "Current password" in Settings
- **WHEN** the vault locks and the user opens it again
- **THEN** Settings is shown and "Current password" is empty

### Requirement: Changing the password
Solvent SHALL let a signed-in user change their password after entering the current one. The new password MUST meet the password strength rule. The vault MUST open with the new password and not with the old one. Every other sign-in MUST end, and the current one goes on with a new token while the old token is refused. Wrong current passwords count toward the sign-in limits. Neither password MUST leave the browser.

#### Scenario: Password changed
- **GIVEN** an open vault with the holding "Zurich savings"
- **WHEN** the user opens Settings, enters the current password and a new strong password in "Current password" and "New password", and chooses "Change password"
- **THEN** Solvent says the password was changed, the vault stays open, and after locking, the new password opens the vault with "Zurich savings" and the old one does not

#### Scenario: Wrong current password
- **GIVEN** an open vault
- **WHEN** the user enters a wrong current password and a new strong password and chooses "Change password"
- **THEN** Solvent says the current password is wrong and the old password still opens the vault

#### Scenario: Weak new password
- **GIVEN** an open vault
- **WHEN** the user enters the right current password and the new password "passwordpassword"
- **THEN** Solvent says the password is too easy to guess, changes nothing and the old password still opens the vault

#### Scenario: Other sign-ins end
- **GIVEN** a user signed in in two browsers
- **WHEN** one of them changes the password
- **THEN** the other browser's request for the vault's records is refused with the status 401, and the first browser's is answered

#### Scenario: Current sign-in gets a new token
- **GIVEN** a signed-in user who keeps the cookie
- **WHEN** they change the password
- **THEN** the answer sets a different cookie, a request with the old cookie is refused with the status 401 and a request with the new one is answered

#### Scenario: Wrong current passwords are limited
- **GIVEN** a signed-in user
- **WHEN** their browser sends 10 password changes with a wrong current password and then one with the right one
- **THEN** the last one is refused with the status 429 and the password is unchanged

#### Scenario: Key not wrapped again
- **GIVEN** a signed-in account
- **WHEN** the browser sends a password change whose wrapped data key is the one already stored
- **THEN** the server refuses it and the old password still opens the vault

#### Scenario: Passwords stay in the browser
- **GIVEN** an open vault
- **WHEN** the user changes the password
- **THEN** no request the browser sends contains the old or the new password

#### Scenario: Replaced sign-in
- **GIVEN** a browser tab with the vault of one account open, in which another sign-in, of a second account, has replaced the browser's sign-in
- **WHEN** the tab sends a password change with the right current password of the first account
- **THEN** the server refuses it with the status 409, and neither account's password is changed

### Requirement: Deleting the account
Solvent SHALL let a signed-in user delete their account after entering their password and confirming. Deleting MUST remove everything in the account at once, end all its sign-ins and keep nothing in reserve.

#### Scenario: Account deleted
- **GIVEN** an open vault with a holding
- **WHEN** the user opens Settings, chooses "Delete account", enters the password in "Password", and chooses "Confirm delete account"
- **THEN** the sign-in screen appears, the user can no longer sign in, and the server's database holds no account, record or sign-in of that user

#### Scenario: Not confirmed
- **GIVEN** an open vault
- **WHEN** the user chooses "Delete account" and then "Cancel"
- **THEN** the account remains and the vault stays open

#### Scenario: Wrong password
- **GIVEN** an open vault with a holding
- **WHEN** the user enters a wrong password and chooses "Confirm delete account"
- **THEN** Solvent says the password is wrong and the account and its holding remain

#### Scenario: Other sign-ins end
- **GIVEN** a user signed in in two browsers
- **WHEN** one of them deletes the account
- **THEN** the other browser's request for the vault's records is refused with the status 401

#### Scenario: Wrong passwords are limited
- **GIVEN** a signed-in user
- **WHEN** their browser asks to delete the account with a wrong password 10 times and then with the right one
- **THEN** the last one is refused with the status 429 and the account remains

### Requirement: Invite checked before hashing
Solvent MUST refuse the creation of an account with an invalid, used or expired invite with the status 403 before it hashes any password. Hashing the password of a valid invite MUST NOT stop other requests, and MUST wait for the same limited number of places as checking a password at sign-in, answering 503 when none becomes free.

#### Scenario: Made-up invite
- **GIVEN** a server with no invite
- **WHEN** a client sends a request to create an account with a made-up invite
- **THEN** the server answers 403 and no account exists

#### Scenario: Others are not held up
- **GIVEN** a server and 40 clients that keep sending requests to create an account with made-up invites
- **WHEN** a signed-in user asks for their records
- **THEN** the server answers within 500 milliseconds

### Requirement: Request bodies are limited
Solvent MUST refuse a request body larger than 16 KiB with the status 413, except for these routes. Saving or deleting one record of a signed-in account with the new list of records MAY have a body of up to 8 MiB. Creating an account MAY have a body of up to 1 MiB. Saving all records of a signed-in account MAY have a body of up to 48 MiB. A request to save all records without a sign-in MUST be limited like any other route. A refused request SHALL change nothing.

#### Scenario: Large body to sign in
- **GIVEN** a server
- **WHEN** a client sends a sign-in request with a body of 1 MiB
- **THEN** the server answers 413

#### Scenario: Large body without a sign-in
- **GIVEN** a server and no sign-in
- **WHEN** a client sends a request to save all records with a body of 1 MiB
- **THEN** the server answers 413 or 401 and stores nothing

#### Scenario: Large body of a signed-in account
- **GIVEN** a signed-in account
- **WHEN** the browser saves all records with a body of 1 MiB that holds valid records
- **THEN** the server accepts it

#### Scenario: Body beyond every limit
- **GIVEN** a signed-in account
- **WHEN** the browser sends a body of 49 MiB to save all records
- **THEN** the server answers 413 and the account's records are unchanged

#### Scenario: Large list with one record
- **GIVEN** a signed-in account
- **WHEN** the browser saves one record with a list of records in a body of 1 MiB
- **THEN** the server accepts it

#### Scenario: Large body to save one record without a sign-in
- **GIVEN** a server and no sign-in
- **WHEN** a client sends a request to save one record with a body of 1 MiB
- **THEN** the server answers 413 or 401 and stores nothing

### Requirement: Rate lookups are limited
Solvent MUST remember the rates found for a date for at least 10 minutes, so that further requests for that date make no new lookup. Solvent MUST run fewer rate lookups at the same time than it has threads to serve requests, and MUST answer a request that finds no free place at once with the status 503. A slow rate source MUST NOT stop requests that need no lookup.

#### Scenario: Same date again
- **GIVEN** a signed-in user whose rates for 2026-03-06 were just looked up
- **WHEN** the browser asks for the rates of 2026-03-06 again
- **THEN** the server answers with the same rates and asks the sources nothing

#### Scenario: Slow sources
- **GIVEN** rate sources that answer only after 8 seconds and a signed-in user
- **WHEN** the browser asks for the rates of 10 different dates at once and then for the user's records
- **THEN** some of the rate requests are answered 503 at once and the records arrive within 500 milliseconds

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

### Requirement: An untrusted forwarded header is logged
Solvent SHALL write a warning to its log, at most once a minute, when an `X-Forwarded-For` header arrives from a connection that is not a trusted proxy. The warning contains no address.

#### Scenario: Header without a trusted proxy
- **GIVEN** the server told to trust no proxy
- **WHEN** a request arrives with an `X-Forwarded-For` header
- **THEN** the log holds a warning about a forwarded header from an untrusted connection, and it contains no address

#### Scenario: Header from a trusted proxy
- **GIVEN** the server told to trust 1 proxy at 127.0.0.1
- **WHEN** a request arrives from that proxy with an `X-Forwarded-For` header
- **THEN** the log holds no such warning

#### Scenario: Header repeated within a minute
- **GIVEN** the server told to trust no proxy
- **WHEN** 5 requests with an `X-Forwarded-For` header arrive within a minute
- **THEN** the log holds exactly one such warning

### Requirement: A restore outdates earlier sign-ins
Solvent MUST refuse every change to the records of an account, whether it saves, adds or deletes a record or replaces all of them, from a sign-in that loaded the records before the account's latest restore and has not loaded them since. The refusal MUST have the status 409 and leave the records unchanged. This MUST hold whatever versions the records have.

#### Scenario: Outdated device saves a changed record
- **GIVEN** two sign-ins of one account that both loaded a record in version 3, and a restore from the first that replaced the records with the same record in version 1
- **WHEN** the second sends that record in version 4
- **THEN** the server refuses it with the status 409 and the restored record is unchanged

#### Scenario: Outdated device adds a record
- **GIVEN** two sign-ins of one account that both loaded the records, and a restore from the first that removed a record
- **WHEN** the second sends a new record
- **THEN** the server refuses it with the status 409 and the account holds only the restored records

#### Scenario: Outdated device deletes a record
- **GIVEN** two sign-ins of one account that both loaded the records, and a restore from the first
- **WHEN** the second deletes a record
- **THEN** the server refuses it with the status 409 and the record is still there

#### Scenario: Outdated device loads again
- **GIVEN** two sign-ins of one account, and a restore from the first after both loaded the records
- **WHEN** the second loads the records and then sends a newer version of a restored record
- **THEN** the server sends the restored records and accepts the newer version

#### Scenario: Sign-in after a restore
- **GIVEN** a restore of an account's records
- **WHEN** the person signs in again and sends a newer version of a restored record
- **THEN** the server accepts it

### Requirement: Recorded password protection
Solvent SHALL record with each account the settings of the password protection its key was made with, and MUST refuse to sign in when the recorded settings are weaker than those of a new vault.

#### Scenario: Settings recorded
- **WHEN** a person creates a vault
- **THEN** the account holds the settings of its password protection

#### Scenario: Weaker settings
- **GIVEN** an account whose answer to the sign-in lookup names weaker settings than a new vault uses
- **WHEN** the user signs in with the right password
- **THEN** Solvent refuses to sign in, says the account's protection is too weak and opens nothing

#### Scenario: New password uses current settings
- **GIVEN** an open vault
- **WHEN** the user changes the password
- **THEN** the account holds the settings of a new vault and the user signs in with the new password

### Requirement: Ways to sign in
Solvent SHALL let an account hold a list of ways to sign in, each with a key pair of its own and the key of the vault stored for it. The password SHALL be the only way for now, and the user MUST NOT notice the list.

#### Scenario: One way for a new vault
- **WHEN** a person creates a vault
- **THEN** the account holds exactly one way to sign in, a password, with a public key and the vault key stored for it, and the vault opens with the password

#### Scenario: Changed password keeps the vault
- **GIVEN** an open vault with a holding
- **WHEN** the user changes the password and signs in again with the new one
- **THEN** the vault shows that holding and the account still holds one way to sign in with the same public key

### Requirement: Existing vaults are converted
Solvent SHALL convert a vault made by an earlier version once, when the user next opens it, without losing anything.

#### Scenario: Earlier vault
- **GIVEN** an account made by an earlier version, with a holding
- **WHEN** the user signs in with the right password
- **THEN** the vault shows that holding, the account now holds its protection settings and one way to sign in, and the next sign-in opens the vault as well

#### Scenario: Earlier vault with a password written with separate marks
- **GIVEN** an account made by an earlier version with a password whose "ü" is written as "u" and a separate mark
- **WHEN** the user signs in with that password
- **THEN** Solvent shows the same message as for a wrong password and opens nothing

### Requirement: A new sign-in replaces the previous one
Solvent SHALL end the sign-in a browser presents when it signs in again, and every sign-in MUST get a new token. The ended token MUST be refused.

#### Scenario: Signing in again
- **GIVEN** a user who signed in and keeps the first cookie
- **WHEN** they sign in again in the same browser and request the vault's records with the first cookie
- **THEN** the server refuses it with the status 401, and the cookie of the second sign-in is answered

#### Scenario: Another browser stays signed in
- **GIVEN** a user signed in in two browsers
- **WHEN** one of them signs in again
- **THEN** the other browser's request for the vault's records is still answered

### Requirement: Session cookie
Solvent SHALL name its session cookie `__Host-solvent_session` and set it with `Secure`, `HttpOnly`, `SameSite=Lax` and the path `/`. The answer that deletes the cookie MUST carry `Secure` too.

#### Scenario: Cookie set
- **WHEN** a user signs in
- **THEN** the cookie is named `__Host-solvent_session`, carries `Secure`, `HttpOnly`, `SameSite=Lax` and `Path=/`, and has no `Domain`

#### Scenario: Cookie deleted
- **GIVEN** a signed-in user
- **WHEN** they sign out
- **THEN** the answer deletes the cookie `__Host-solvent_session` and carries `Secure`

### Requirement: A locked vault leaves nothing readable in memory
Solvent MUST NOT keep holding names or values, or a password typed to create a vault or to change the password, in the memory of the page once the vault is locked.

#### Scenario: Memory after a lock
- **GIVEN** an open vault with a holding named "Memory holding" valued 6419731
- **WHEN** the vault locks
- **THEN** a snapshot of the page's memory holds neither "Memory holding" nor "6419731"

#### Scenario: Memory after creating a vault
- **GIVEN** a new vault created with a password
- **WHEN** the vault locks
- **THEN** a snapshot of the page's memory does not hold the password

#### Scenario: Memory after changing the password
- **GIVEN** an open vault whose password was changed to a new one
- **WHEN** the vault locks
- **THEN** a snapshot of the page's memory holds neither the old nor the new password

### Requirement: Usernames are checked
Solvent MUST accept a username only when it holds 1 to 64 characters after spaces at its start and end are removed and none of them is a control character. Solvent SHALL treat usernames that differ only in capital letters as the same.

#### Scenario: Longest username
- **GIVEN** a valid invite
- **WHEN** a person creates an account with a username of 64 characters
- **THEN** the account is created

#### Scenario: Username too long
- **GIVEN** a valid invite
- **WHEN** a person creates an account with a username of 65 characters
- **THEN** the server refuses it with the status 400 and creates no account

#### Scenario: Empty username
- **GIVEN** a valid invite
- **WHEN** a person creates an account with a username of only spaces
- **THEN** the server refuses it with the status 400 and creates no account

#### Scenario: Capital letters
- **GIVEN** an account named "anna"
- **WHEN** a person creates an account with the username "Anna" and another valid invite
- **THEN** the server refuses it with the status 409

### Requirement: Password checks are limited for the whole server
Solvent MUST run at most 4 password checks at the same time, whoever asks. A check that finds no free place within 10 seconds MUST be answered with the status 503. Requests that need no password check MUST NOT wait for one.

#### Scenario: Many sign-ins at once
- **GIVEN** a server and a signed-in user
- **WHEN** 40 sign-ins for unknown usernames arrive at once and the user asks for the vault's records meanwhile
- **THEN** every sign-in is answered with the status 401, 429 or 503 and the records arrive within 500 milliseconds

### Requirement: An account holds a limited number of sign-ins
Solvent MUST let one account hold at most 10 sign-ins at the same time. A new sign-in beyond that MUST end the sign-in that was unused for the longest time, and the ended token MUST be refused.

#### Scenario: Ten sign-ins
- **GIVEN** an account
- **WHEN** it signs in 10 times, each in another browser
- **THEN** all 10 sign-ins are answered when they request the vault's records

#### Scenario: An eleventh sign-in
- **GIVEN** an account signed in 10 times, each in another browser
- **WHEN** it signs in an eleventh time in another browser
- **THEN** the sign-in unused for the longest time is refused with the status 401 and the other 10 are answered

### Requirement: A damaged record does not block the vault
Solvent SHALL open a vault with every record it can read, even when other records cannot be read. Solvent MUST say how many records are damaged, on every screen of the open vault, for as long as any are. A vault without damaged records MUST NOT show the notice.

#### Scenario: One damaged record
- **GIVEN** a vault with the holdings "Savings" and "Car" where one further record of the vault is damaged
- **WHEN** the user signs in with the right username and password
- **THEN** the vault is open and shows "Savings" and "Car", and Solvent says that 1 record is damaged

#### Scenario: Several damaged records
- **GIVEN** a vault with the holding "Savings" where two further records of the vault are damaged
- **WHEN** the user signs in with the right username and password
- **THEN** the vault is open and shows "Savings", and Solvent says that 2 records are damaged

#### Scenario: Nothing damaged
- **GIVEN** a vault with the holding "Savings" and no damaged record
- **WHEN** the user signs in with the right username and password
- **THEN** the vault is open and Solvent says nothing about damaged records

### Requirement: Missing, added and replaced records are noticed
Solvent SHALL compare the records the server sends with the encrypted list of records and versions the vault keeps, and MUST say, on every screen of the open vault for as long as it differs, how many records are missing, how many were added and how many were replaced by an earlier version. The vault MUST still open with every record that is readable. A vault that matches its list MUST NOT show the notice.

#### Scenario: Missing record
- **GIVEN** a vault with the holdings "Savings" and "Car", and a record of the vault removed from the server's storage
- **WHEN** the user signs in
- **THEN** the vault is open and Solvent says that 1 record is missing

#### Scenario: Added record
- **GIVEN** a vault with the holding "Savings" and two records added to the server's storage without the user
- **WHEN** the user signs in
- **THEN** the vault is open and Solvent says that 2 records were added

#### Scenario: Record replaced by an earlier version
- **GIVEN** a vault with the holding "Savings" whose value was corrected once, and the corrected value replaced in the server's storage by its earlier version
- **WHEN** the user signs in
- **THEN** the vault is open and Solvent says that 1 record was replaced by an earlier version

#### Scenario: Nothing differs
- **GIVEN** a vault with the holding "Savings" whose value was corrected and a second holding deleted
- **WHEN** the user signs in
- **THEN** the vault is open and Solvent says nothing about missing, added or replaced records

#### Scenario: Whole earlier state
- **GIVEN** a vault and a copy of the server's storage for it, a holding added after the copy, and the whole storage for the vault put back to the copy
- **WHEN** the user signs in
- **THEN** the vault is open and Solvent says nothing about missing, added or replaced records

### Requirement: A change and the list are stored together
Solvent MUST store each change to a record together with the new list of records, or neither. A change made while another device saved at the same time MUST NOT be stored with a list that lacks the other device's change, and a connection lost between two requests MUST NOT leave a list that differs from the records.

#### Scenario: Two devices save at the same time
- **GIVEN** a vault open on two devices
- **WHEN** both devices add a holding at the same time and the user then signs in again
- **THEN** both holdings are shown and Solvent says nothing about missing, added or replaced records

#### Scenario: Save refused
- **GIVEN** an open vault and a server that refuses to save a record
- **WHEN** the user records a value
- **THEN** the server keeps the records and the list as they were

#### Scenario: Connection lost after saving
- **GIVEN** an open vault with two holdings whose deletion needs several requests
- **WHEN** the connection is lost after some of those requests and the user signs in again
- **THEN** Solvent says nothing about missing, added or replaced records

### Requirement: Existing vaults get their list
Solvent SHALL give a vault that has no list of records the list of the records it finds, the next time the user opens it, and MUST NOT say anything about missing, added or replaced records at that first opening.

#### Scenario: Vault without a list
- **GIVEN** a vault with the holding "Savings" made before the list existed
- **WHEN** the user signs in, locks, removes a record from the server's storage and signs in again
- **THEN** the first opening says nothing about missing records and the second says that 1 record is missing

### Requirement: Open sign-ins are listed
Solvent SHALL show a signed-in user in Settings the open sign-ins of their account, each with the time it began, and mark the current one. It MUST name no device, address or browser, and the server MUST NOT send any. A sign-in that has ended MUST NOT be listed.

#### Scenario: Two sign-ins
- **GIVEN** a user signed in in two browsers
- **WHEN** the user opens Settings in the first browser
- **THEN** Settings lists 2 sign-ins, each with the time it began, and marks exactly one of them as the current one

#### Scenario: Nothing names a device
- **GIVEN** a user signed in in two browsers
- **WHEN** the first browser asks for the list of sign-ins
- **THEN** each entry holds only an id, the time it began and whether it is the current one

#### Scenario: Ended sign-in not listed
- **GIVEN** a user signed in in two browsers, the second of which signed out
- **WHEN** the user opens Settings in the first browser
- **THEN** Settings lists 1 sign-in

### Requirement: Ending sign-ins
Solvent SHALL let a signed-in user end one of the open sign-ins of their account, or all of them including the current one, after entering the password. Wrong passwords count toward the sign-in limits. An ended sign-in MUST be refused from then on, and its vault locks on its next contact with the server. The password MUST NOT leave the browser.

#### Scenario: End one sign-in
- **GIVEN** a user signed in in two browsers
- **WHEN** the user opens Settings in the first browser, chooses "End" at the other sign-in, enters the password in "Password" and confirms with "Confirm end sign-in"
- **THEN** Solvent lists 1 sign-in, and the second browser's request for the vault's records is refused with the status 401

#### Scenario: End all sign-ins
- **GIVEN** a user signed in in two browsers
- **WHEN** the user chooses "End all sign-ins" in the first browser, enters the password in "Password" and confirms with "Confirm end sign-in"
- **THEN** the sign-in screen appears in the first browser, both browsers' requests for the vault's records are refused with the status 401, and the user can sign in again

#### Scenario: End the current sign-in
- **GIVEN** a user signed in in two browsers
- **WHEN** the user ends the current sign-in in the first browser with the password
- **THEN** the sign-in screen appears in the first browser and the second browser's request for the vault's records is answered

#### Scenario: Ended sign-in locks on its next contact
- **GIVEN** a vault open in a second browser with a holding, whose sign-in the first browser ended
- **WHEN** the user records a value in the second browser
- **THEN** the sign-in screen appears there and the page contains no holding name or value

#### Scenario: Wrong password
- **GIVEN** a user signed in in two browsers
- **WHEN** the user tries to end the other sign-in with a wrong password
- **THEN** Solvent says the password is wrong and both sign-ins are still answered

#### Scenario: Not confirmed
- **GIVEN** a user signed in in two browsers
- **WHEN** the user chooses "End" at the other sign-in and then "Cancel"
- **THEN** both sign-ins are still answered

#### Scenario: Wrong passwords are limited
- **GIVEN** a signed-in user
- **WHEN** their browser asks to end all sign-ins with a wrong password 10 times and then with the right one
- **THEN** the last one is refused with the status 429 and the sign-ins remain

#### Scenario: Another account's sign-in
- **GIVEN** two accounts with one sign-in each
- **WHEN** the first account asks to end the id of the second account's sign-in with its own password
- **THEN** the server ends nothing and the second account's sign-in is still answered

#### Scenario: Password stays in the browser
- **GIVEN** an open vault
- **WHEN** the user ends a sign-in
- **THEN** no request the browser sends contains the password

### Requirement: A new password is typed twice
Solvent SHALL ask for a new password twice when creating a vault and when a user changes their password. Solvent MUST accept the password only if both entries are the same. Otherwise Solvent MUST say that the two passwords are not the same, change nothing and keep the other fields as typed. A password manager MAY fill both fields. Signing in and restoring a backup MUST ask for a password once.

#### Scenario: Vault created with a repeated password
- **GIVEN** an unused invite link
- **WHEN** the person enters a free username and the same strong password in "Password" and "Repeat password", chooses CHF, confirms that a lost password cannot be recovered and submits
- **THEN** the empty vault is open

#### Scenario: Different passwords when creating a vault
- **GIVEN** an unused invite link
- **WHEN** the person enters the username "anna", a strong password in "Password", another strong password in "Repeat password", chooses CHF, confirms the lost password warning and submits
- **THEN** no vault is created, Solvent says the two passwords are not the same, the username and the currency are still filled in and the invite link stays usable

#### Scenario: Different new passwords when changing
- **GIVEN** an open vault
- **WHEN** the user enters the right current password, a strong password in "New password" and another in "Repeat new password" and chooses "Change password"
- **THEN** Solvent says the two passwords are not the same, the current password is still filled in, and the old password still opens the vault

#### Scenario: Password changed with a repeated password
- **GIVEN** an open vault
- **WHEN** the user enters the current password and the same strong password in "New password" and "Repeat new password" and chooses "Change password"
- **THEN** Solvent says the password was changed and after locking, the new password opens the vault

#### Scenario: Signing in asks once
- **GIVEN** a locked vault
- **WHEN** the person opens the sign-in screen
- **THEN** it has one field for the password and no "Repeat password"
