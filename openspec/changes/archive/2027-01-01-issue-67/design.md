# Design

- The backup file gets an optional field `manifest`: a record of type `manifest` and id `manifest0000` in version 1, sealed with the vault's data key like any record, holding the list of `{id, type, version}` of all records. The same list is what issue 84 keeps in the vault.
- Restore opens the manifest when present and requires the records to match it exactly (no record missing, added or in another version). A file without it restores as before.
- Every record is opened and its content checked for the shape `loadVault` reads (settings has a currency text; holding has a name text; value has holding id, date, value that is a number; rate has unit, date, rate that is a number; dimension has a name and categories). Any failure is "damaged" before anything is sent.
- If `replaceRecords` fails, restore reads the records again and compares them with what it sent. Equal: restore succeeded and the vault is returned. Different: nothing was replaced, error as before. Reading fails too: the error says the outcome is unknown.
