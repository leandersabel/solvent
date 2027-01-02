## Why

A vault open on two devices refuses a change from the device that is behind, and it keeps two values for one date when both devices record one. Issue #149.

## What Changes

- The last save wins for every record of the vault. It replaces what another device saved, without a message.
- A holding has one value per date, and a unit one rate per date, also when two devices record at the same time.
- After a save, the device shows what the other device changed.
- The refusal of an older record version goes away. Only a device that still shows the vault from before a restore stays refused.
