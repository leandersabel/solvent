# administration Specification

## Purpose

Lets an administrator manage who may join Solvent without ever holding or reading a vault.

## Requirements

### Requirement: First administrator
Solvent SHALL let whoever runs the server create the first administrator's invite link on that machine, and in no other way. It MUST refuse to create one once an administrator exists.

#### Scenario: Link on the machine
- **GIVEN** an installation with no administrator
- **WHEN** the operator asks for the first administrator's invite link on the server machine
- **THEN** Solvent prints a link that offers to create an administrator account

#### Scenario: Administrator already exists
- **GIVEN** an installation with an administrator
- **WHEN** the operator asks for the first administrator's invite link on the server machine
- **THEN** Solvent prints no link and says an administrator exists

#### Scenario: No way over the network
- **GIVEN** an installation with no administrator
- **WHEN** someone asks the server over the network to create an administrator's invite
- **THEN** the server refuses and no invite exists

### Requirement: Creating an administrator account
Solvent SHALL create an administrator account from an administrator invite link, a username and a password, and MUST NOT ask for a main currency, a lost password confirmation, an email address or a phone number.

#### Scenario: Administrator created
- **GIVEN** an unused administrator invite link
- **WHEN** the person enters a free username and a strong password and submits
- **THEN** the administration screen is open

#### Scenario: Weak password
- **GIVEN** an unused administrator invite link
- **WHEN** the person enters the password "passwordpassword"
- **THEN** no account is created and Solvent says the password is too easy to guess

#### Scenario: Used link
- **GIVEN** an administrator invite link that already created an account
- **WHEN** a person opens it
- **THEN** Solvent says the link is not valid and offers no way to create an account

### Requirement: Administrators hold no vault
An administrator account MUST have no vault. Solvent SHALL give an administrator no stored vault data and accept none from one.

#### Scenario: Administration screen
- **GIVEN** an administrator
- **WHEN** they sign in
- **THEN** Solvent shows the administration screen, with no holding, net worth or vault

#### Scenario: Records refused
- **GIVEN** a signed-in administrator
- **WHEN** their browser asks for vault records or sends one
- **THEN** the server refuses with the status 403 and stores nothing

### Requirement: Administrators sign in like users
An administrator SHALL sign in with a username and password, under the same limits, locking and answers as a user.

#### Scenario: Wrong password
- **GIVEN** an administrator with the username "boss" and a user with the username "anna"
- **WHEN** someone signs in as "boss" with a wrong password, and as "anna" with a wrong password
- **THEN** both attempts show the same message, and the server's answers have the same status and the same fields

#### Scenario: Locked after leaving
- **GIVEN** an open administration screen
- **WHEN** the user locks it
- **THEN** the sign-in screen appears and the page contains no username of another account

### Requirement: An idle administration screen locks
Solvent SHALL lock an open administration screen after 5 minutes without use, and when the page is closed or left. Once locked, the server MUST refuse the administrator's requests until they sign in again. The server MUST also end any sign-in, of an administrator or a user, that has gone 30 minutes without a request.

#### Scenario: Left idle
- **GIVEN** an open administration screen
- **WHEN** 5 minutes pass without any use
- **THEN** the sign-in screen appears, the page contains no username of another account, and the server refuses a request to list accounts with the status 401

#### Scenario: Leaving the page
- **GIVEN** an open administration screen
- **WHEN** the user opens Solvent in a new tab after closing the page
- **THEN** the sign-in screen appears and the server refuses a request to list accounts with the status 401

#### Scenario: Server ends an unused sign-in
- **GIVEN** a signed-in administrator
- **WHEN** their browser makes no request for 31 minutes and then asks to list accounts
- **THEN** the server refuses with the status 401

### Requirement: Inviting a user
Solvent SHALL let an administrator create an invite link for a user. The link is shown once, when it is created.

#### Scenario: Invite created
- **GIVEN** a signed-in administrator
- **WHEN** they create an invite
- **THEN** Solvent shows a link, and opening it offers to create a vault

#### Scenario: Not an administrator
- **GIVEN** a signed-in user
- **WHEN** their browser asks to create or list invites
- **THEN** the server refuses with the status 403

### Requirement: Open invites
Solvent SHALL let an administrator see the open invites of both kinds, each with its kind and its expiry, and call one back, after which its link is no longer valid. An invite that is used or has expired is not open.

#### Scenario: List
- **GIVEN** an administrator who created two invites, one of which was used
- **WHEN** they open the invites
- **THEN** Solvent lists one open invite with its expiry

#### Scenario: Call back
- **GIVEN** an administrator and an open invite
- **WHEN** they call it back and a person opens its link
- **THEN** Solvent says the link is not valid and offers no way to create a vault

#### Scenario: Administrator invite listed
- **GIVEN** an administrator who created an invite for an administrator
- **WHEN** they open the invites
- **THEN** Solvent lists the invite as one for an administrator

### Requirement: Invites cannot be read from the server
Solvent MUST NOT store or log an invite token in a readable form, and MUST NOT send it to the server except to use it.

#### Scenario: Link fragment
- **WHEN** an administrator creates an invite and a person opens its link
- **THEN** no request line or log entry of the server contains the token until the person submits it to create the account

#### Scenario: Database
- **GIVEN** an invite created by an administrator
- **WHEN** the server's database files are searched
- **THEN** they do not contain the token

### Requirement: Inviting an administrator
Solvent SHALL let an administrator create an invite link for another administrator. The link is shown once, when it is created.

#### Scenario: Administrator invite created
- **GIVEN** a signed-in administrator
- **WHEN** they create an invite for an administrator
- **THEN** Solvent shows a link, and opening it offers to create an administrator account

#### Scenario: Not an administrator
- **GIVEN** a signed-in user
- **WHEN** their browser asks to create an administrator invite
- **THEN** the server refuses with the status 403 and no invite exists

### Requirement: Removing an account
Solvent SHALL let an administrator remove any account after confirming that this destroys its vault. Removing an account MUST delete everything in it at once and end its sessions. "Remove" SHALL be set apart from "End all sign-ins". This is the administrator's only destructive action.

#### Scenario: Account removed
- **GIVEN** an administrator and a user with a holding
- **WHEN** the administrator removes the user and confirms
- **THEN** the user's name is gone from the accounts and the user can no longer sign in

#### Scenario: Not confirmed
- **GIVEN** an administrator and a user
- **WHEN** the administrator chooses to remove the user and cancels the confirmation
- **THEN** the account remains and the user can still sign in

#### Scenario: Remove apart from End all sign-ins
- **GIVEN** an administrator and a user
- **WHEN** the administrator opens the accounts
- **THEN** in the row of the user "Remove" is at least 24 pixels away from "End all sign-ins"

#### Scenario: Not an administrator
- **GIVEN** a signed-in user and another user
- **WHEN** the first user's browser asks to list accounts or remove the other user
- **THEN** the server refuses with the status 403 and the other user remains

### Requirement: The last administrator stays
Solvent MUST NOT let the last administrator be removed, by themselves or by anyone else.

#### Scenario: Only administrator
- **GIVEN** an installation with one administrator
- **WHEN** they try to remove their own account
- **THEN** Solvent refuses, says the last administrator cannot be removed, and the account remains

#### Scenario: Another administrator exists
- **GIVEN** two administrators
- **WHEN** one removes the other and confirms
- **THEN** the other can no longer sign in and the first still can

### Requirement: Administrators change their password
Solvent SHALL let a signed-in administrator change their password on the administration screen after entering the current one. The new password MUST meet the password strength rule. The new password MUST open the administrator's sign-in and the old one MUST NOT. Every other sign-in of the account MUST end, and the current one goes on. Wrong current passwords count toward the same sign-in limits as wrong passwords at sign-in. Neither password MUST leave the browser.

#### Scenario: Password changed
- **GIVEN** an open administration screen
- **WHEN** the administrator enters the current password and a new strong password in "Current password" and "New password", and chooses "Change password"
- **THEN** Solvent says the password was changed, the screen stays open, and after locking, the new password signs in and the old one does not

#### Scenario: Wrong current password
- **GIVEN** an open administration screen
- **WHEN** the administrator enters a wrong current password and a new strong password and chooses "Change password"
- **THEN** Solvent says the current password is wrong and the old password still signs in

#### Scenario: Weak new password
- **GIVEN** an open administration screen
- **WHEN** the administrator enters the right current password and the new password "passwordpassword"
- **THEN** Solvent says the password is too easy to guess, changes nothing and the old password still signs in

#### Scenario: Other sign-ins end
- **GIVEN** an administrator signed in in two browsers
- **WHEN** one of them changes the password
- **THEN** the other browser's request to list accounts is refused with the status 401, and the first browser's is answered

#### Scenario: Wrong current passwords are limited
- **GIVEN** a signed-in administrator
- **WHEN** their browser sends 10 password changes with a wrong current password and then one with the right one
- **THEN** the last one is refused with the status 429 and the password is unchanged

#### Scenario: Passwords stay in the browser
- **GIVEN** an open administration screen
- **WHEN** the administrator changes the password
- **THEN** no request the browser sends contains the old or the new password

### Requirement: Security events are logged
Solvent SHALL write one entry to its log for each of these events: a successful sign-in, a failed sign-in, a password change, a request refused for a missing right, an invite created, an invite used, an account created, an account removed, a request that changes data without the `X-Solvent-Request` header, and a failed rate lookup. An entry names the kind of event and, where one applies, the username, and no address. It never holds a password, key or token.

#### Scenario: Sign-in succeeds
- **GIVEN** an account named "anna"
- **WHEN** anna signs in with the right password
- **THEN** the log holds one entry that names a successful sign-in and "anna"

#### Scenario: Sign-in fails
- **GIVEN** an account named "anna"
- **WHEN** someone signs in as anna with a wrong password
- **THEN** the log holds one entry that names a failed sign-in and "anna", and no address

#### Scenario: Password changed
- **GIVEN** a signed-in account named "anna"
- **WHEN** anna changes her password
- **THEN** the log holds one entry that names a password change and "anna"

#### Scenario: Right missing
- **GIVEN** a signed-in user who is not an administrator
- **WHEN** they call an administrator's route
- **THEN** the log holds one entry that names a refused request

#### Scenario: Invites and accounts
- **GIVEN** a signed-in administrator
- **WHEN** they create an invite, a person creates an account with it, and the administrator removes that account
- **THEN** the log holds one entry each for the invite created, the invite used, the account created and the account removed, and none contains the invite token

#### Scenario: Request without header
- **WHEN** a request that changes data arrives without the `X-Solvent-Request` header
- **THEN** the log holds one entry that names a request refused for the missing header

#### Scenario: Rate lookup fails
- **GIVEN** a rate source that answers with a certificate error
- **WHEN** a signed-in user asks for rates
- **THEN** the log holds one entry that names a failed rate lookup

### Requirement: Log entries carry their time
Every entry in the log SHALL start with the time it was written, in UTC.

#### Scenario: Time of an entry
- **WHEN** the server writes any entry to its log
- **THEN** the entry starts with a date and time in UTC that is within a minute of the actual time

### Requirement: Names cannot forge log entries
Solvent MUST write every name into the log in escaped form, and MUST refuse a username that holds a control character.

#### Scenario: Line break in a username
- **WHEN** someone enters ten wrong passwords for a username that holds a line break followed by the text "WARNING solvent: sign-in locked for username anna"
- **THEN** every line of the log that holds the text begins with a time and names the whole username in escaped form, and no line names a lock for "anna"

#### Scenario: Control character when creating an account
- **GIVEN** a valid invite
- **WHEN** a person creates an account with a username that holds a control character
- **THEN** Solvent refuses the request and creates no account

### Requirement: Ending all sign-ins of an account
Solvent SHALL let an administrator end all sign-ins of any account after confirming, without removing or changing anything else in it. The administrator MUST NOT be shown how many sign-ins the account has. The person whose sign-ins ended signs in again with the same password and finds the vault unchanged.

#### Scenario: Sign-ins ended
- **GIVEN** an administrator and a user with a holding, signed in in two browsers
- **WHEN** the administrator chooses "End all sign-ins" at the user and confirms
- **THEN** both browsers' requests for the vault's records are refused with the status 401, and the user signs in again and finds the holding

#### Scenario: Not confirmed
- **GIVEN** an administrator and a signed-in user
- **WHEN** the administrator chooses "End all sign-ins" at the user and cancels the confirmation
- **THEN** the user's request for the vault's records is still answered

#### Scenario: No count
- **GIVEN** an administrator and a user signed in in two browsers
- **WHEN** the administrator opens the accounts
- **THEN** neither the screen nor the server's answer says how many sign-ins the user has

#### Scenario: Not an administrator
- **GIVEN** a signed-in user and another signed-in user
- **WHEN** the first user's browser asks to end all sign-ins of the other
- **THEN** the server refuses with the status 403 and the other user's sign-in is still answered

### Requirement: Ending sign-ins is logged
Solvent SHALL write one entry to its log each time sign-ins are ended, by the user or by an administrator. An entry names the kind of event and the username of the account, and no address, and never holds a password, key or token.

#### Scenario: User ends sign-ins
- **GIVEN** a signed-in user
- **WHEN** they end all their sign-ins
- **THEN** the log holds an entry for it that names their username

#### Scenario: Administrator ends sign-ins
- **GIVEN** an administrator and a user
- **WHEN** the administrator ends all sign-ins of the user
- **THEN** the log holds an entry for it that names the user's username

### Requirement: An administrator's new password is typed twice
Solvent SHALL ask for a new password twice when creating an administrator and when an administrator changes their password. Solvent MUST accept the password only if both entries are the same. Otherwise Solvent MUST say that the two passwords are not the same, change nothing and keep the other fields as typed. Signing in MUST ask for a password once.

#### Scenario: Administrator created with a repeated password
- **GIVEN** an unused administrator invite link
- **WHEN** the person enters a free username and the same strong password in "Password" and "Repeat password" and submits
- **THEN** the administration screen is open

#### Scenario: Different passwords when creating an administrator
- **GIVEN** an unused administrator invite link
- **WHEN** the person enters the username "boss", a strong password in "Password", another strong password in "Repeat password" and submits
- **THEN** no account is created, Solvent says the two passwords are not the same and the username is still filled in

#### Scenario: Different new passwords when changing
- **GIVEN** an open administration screen
- **WHEN** the administrator enters the right current password, a strong password in "New password" and another in "Repeat new password" and chooses "Change password"
- **THEN** Solvent says the two passwords are not the same, the current password is still filled in, and the old password still signs in

#### Scenario: Password changed with a repeated password
- **GIVEN** an open administration screen
- **WHEN** the administrator enters the current password and the same strong password in "New password" and "Repeat new password" and chooses "Change password"
- **THEN** Solvent says the password was changed and after locking, the new password signs in
