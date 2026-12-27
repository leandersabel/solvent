# Requirements

## Privacy (PRIV)

- PRIV-01: THE SYSTEM SHALL keep every vault readable only with its owner's password, and only in the owner's browser.
- PRIV-02: THE SYSTEM SHALL keep vault contents unreadable to anyone holding the server, its disk or its database.
- PRIV-03: THE SYSTEM SHALL NOT send the user's password out of the browser.
- PRIV-04: WHEN a user loses their password, THE SYSTEM SHALL offer no recovery or reset to anyone, administrators included.
- PRIV-05: WHEN a user creates a vault, THE SYSTEM SHALL require them to confirm that a lost password cannot be recovered before the vault exists.
- PRIV-06: THE SYSTEM SHALL NOT ask for an email address or phone number, and SHALL NOT send mail.
- PRIV-07: THE SYSTEM SHALL NOT keep anything on the device that can open a vault, so that a reload, a closed tab or a later visit requires the password again.
- PRIV-08: WHILE a vault is open, THE SYSTEM SHALL let the user lock it at any moment.
- PRIV-09: WHEN a vault locks, THE SYSTEM SHALL leave nothing readable in the browser, including in its developer tools.
- PRIV-10: WHEN a vault locks, THE SYSTEM SHALL keep the user's unsaved form input and nothing else.
- PRIV-11: WHEN a sign-in fails, THE SYSTEM SHALL respond identically whether or not the username exists or belongs to an administrator.
- PRIV-12: WHEN 20 sign-ins for one username fail within 60 minutes, THE SYSTEM SHALL refuse sign-in for that username for 15 minutes, and a further attempt during the lock SHALL NOT extend it.
- PRIV-13: WHEN 30 sign-ins from one connection fail within 15 minutes, THE SYSTEM SHALL refuse sign-in for every username from that connection, administrators included, for 15 minutes.
- PRIV-14: THE SYSTEM SHALL NOT store a readable IP address and SHALL NOT record devices.
- PRIV-15: WHEN a sign-in from a connection fails, THE SYSTEM SHALL store a trace that cannot be read without the server's secret key, and SHALL delete it after 15 minutes.

## Scope (SCOPE)

- SCOPE-01: THE SYSTEM SHALL record what holdings were worth over time and show the net worth, and SHALL NOT have transactions, spending or budgeting.
- SCOPE-02: WHEN someone without an invite tries to create an account, THE SYSTEM SHALL refuse.
- SCOPE-03: THE SYSTEM SHALL give each person a vault with its own password that no one else can see inside.

## Look (LOOK)

Palette, accents and ground color live in the design file.

- LOOK-01: THE SYSTEM SHALL show the net worth as the largest element on every screen that shows it.
- LOOK-02: THE SYSTEM SHALL align figures right in columns.
- LOOK-03: THE SYSTEM SHALL NOT show a tagline, slogan, welcome tour or promotional copy.
- LOOK-04: THE SYSTEM SHALL NOT animate figures or slide elements in.
- LOOK-05: THE SYSTEM SHALL have a light ground only, with no dark theme.
- LOOK-06: THE SYSTEM SHALL pair every color that carries meaning with a word or an icon that says the same.

## Phone (PHONE)

- PHONE-01: THE SYSTEM SHALL let every screen be read and operated end to end on a phone without sideways panning.
- PHONE-02: WHEN the user enters figures on a phone, THE SYSTEM SHALL support the update across all holdings, in a different shape if needed, such as one holding at a time.
- PHONE-03: THE SYSTEM SHALL let a vault be created and opened on a phone or a tablet.

## Holdings (HOLD)

- HOLD-01: THE SYSTEM SHALL let a holding be anything the user owns or owes.
- HOLD-02: THE SYSTEM SHALL measure a holding in a currency, a metal, or a unit the user names.
- HOLD-03: WHERE a holding is gold, THE SYSTEM SHALL accept grams or troy ounces.
- HOLD-04: THE SYSTEM SHALL treat a brokerage depot as one figure, and SHALL NOT hold share or fund prices, tickers or positions.
- HOLD-05: THE SYSTEM SHALL count what is owed against the net worth, with a debt as a holding of negative value.
- HOLD-06: THE SYSTEM SHALL take values by hand only, and SHALL NOT connect to a bank.
- HOLD-07: THE SYSTEM SHALL let the user file holdings along dimensions they define, each with values they name.
- HOLD-08: WHERE the user defines no dimension, THE SYSTEM SHALL work fully.
- HOLD-09: WHEN a holding ends, THE SYSTEM SHALL offer archiving it or deleting it for good with all its history.
- HOLD-10: WHEN a holding is archived, THE SYSTEM SHALL set it to zero on the archive date and leave every earlier figure unchanged.
- HOLD-11: WHEN an archive is undone, THE SYSTEM SHALL accept values for the holding again and leave its history unchanged.

## Main currency (CCY)

- CCY-01: THE SYSTEM SHALL count everything into one main currency, chosen when the vault is created.
- CCY-02: THE SYSTEM SHALL NOT change the main currency afterwards, except when restoring a backup replaces currency and history together.

## Recording values (REC)

- REC-01: THE SYSTEM SHALL record a figure only for the holdings the user gives one for.
- REC-02: THE SYSTEM SHALL NOT write a figure the user did not give.
- REC-03: THE SYSTEM SHALL NOT count, flag or remind about holdings the user left alone.
- REC-04: THE SYSTEM SHALL accept figures for past dates, years back, including dates before the holding was added.
- REC-05: THE SYSTEM SHALL let any recorded figure or rate be corrected later.
- REC-06: WHEN a rate is published later, THE SYSTEM SHALL NOT change a figure or rate already recorded.
- REC-07: THE SYSTEM SHALL keep every figure exactly as entered, cents included, on any machine, and start a correction from the entered value.

## Rates and prices (RATE)

- RATE-01: WHEN the user records anything, THE SYSTEM SHALL refresh the rate of every currency and metal in the vault for the recorded date.
- RATE-02: THE SYSTEM SHALL propose looked-up rates and let the user change each one.
- RATE-03: WHEN a proposed rate is for an earlier day, such as over a weekend or holiday, THE SYSTEM SHALL show the day it is for.
- RATE-04: WHEN a lookup fails, THE SYSTEM SHALL still let the user record, with every figure enterable by hand.
- RATE-05: WHERE nobody publishes a price, such as a flat per square meter, THE SYSTEM SHALL let the user set it.
- RATE-06: THE SYSTEM SHALL use free public sources only, and SHALL NOT use a paid provider.
- RATE-07: THE SYSTEM SHALL NOT send how much the user holds or which holding was updated in a lookup.
- RATE-08: THE SYSTEM SHALL contact outside sources only when the user records something, never when the user views figures.

## Net worth (NW)

- NW-01: THE SYSTEM SHALL show the net worth in the main currency on the main screen, with assets and debts beside it.
- NW-02: THE SYSTEM SHALL count the total from the exact figures, not the rounded ones shown.
- NW-03: THE SYSTEM SHALL chart the net worth over time, split by any dimension, with every part labeled.
- NW-04: THE SYSTEM SHALL mark on the chart the dates the user recorded something.
- NW-05: THE SYSTEM SHALL state the age of every figure, and SHALL NOT flag any figure as too old.
- NW-06: THE SYSTEM SHALL compute a change from the figures as shown, not from the unrounded values.
- NW-07: WHEN a change rounds to zero, THE SYSTEM SHALL show it as zero with no sign, no arrow and no up or down color.
- NW-08: THE SYSTEM SHALL make the chart usable from the keyboard and offer its numbers as a plain table.

## Dates and numbers (FMT)

- FMT-01: THE SYSTEM SHALL show money in whole units without cents on every screen.
- FMT-02: THE SYSTEM SHALL round each figure on its own, so a holding shows the same figure everywhere and a list need not add up to its total.
- FMT-03: THE SYSTEM SHALL keep the decimals of exchange rates and prices.
- FMT-04: THE SYSTEM SHALL let the user choose the language, the date order and the thousands mark.
- FMT-05: THE SYSTEM SHALL apply those choices to display only, never to what is stored.

## Accounts and administration (ADM)

- ADM-01: THE SYSTEM SHALL provide an administrator account that invites and removes people and holds no financial data.
- ADM-02: THE SYSTEM SHALL NOT let an administrator read a vault, reset a password or recover a vault.
- ADM-03: WHEN an administrator removes an account, THE SYSTEM SHALL destroy its vault, and this is the only destructive action an administrator has.
- ADM-04: THE SYSTEM SHALL let one person hold a separate account as administrator and as user.
- ADM-05: THE SYSTEM SHALL allow several administrators at once.
- ADM-06: THE SYSTEM SHALL NOT remove the last administrator.
- ADM-07: WHEN an administrator creates an invite link, THE SYSTEM SHALL let it work once and stop working when it expires or is called back.
- ADM-08: THE SYSTEM SHALL let the person who installed it set up the first administrator, on the machine it runs on.
- ADM-09: WHEN the user changes their password, THE SYSTEM SHALL let a backup saved earlier still open with the old one.
- ADM-10: WHEN the user deletes their own account, THE SYSTEM SHALL delete everything in it at once and keep nothing in reserve.

## Backups (BAK)

- BAK-01: THE SYSTEM SHALL let the user download the whole vault as one file, locked with their password.
- BAK-02: WHEN a file is restored, THE SYSTEM SHALL replace the whole vault and merge nothing.
- BAK-03: THE SYSTEM SHALL complete a restore entirely, or leave the vault exactly as it was.
- BAK-04: THE SYSTEM SHALL restore a file from an older version into a newer one.
- BAK-05: THE SYSTEM SHALL NOT let a backup file serve as a way in when the password is forgotten.

## Installing (INST)

- INST-01: THE SYSTEM SHALL ask for as few settings as possible when installed.
- INST-02: WHERE it runs on TrueNAS, THE SYSTEM SHALL install entirely through the TrueNAS screens.
- INST-03: THE SYSTEM SHALL protect itself however it is installed, without any container option.
- INST-04: THE SYSTEM SHALL NOT run as root.
