## Decisions

- One `event` helper in `limits.py` writes every security line. It takes a fixed message and values, and writes each value with `%r`, so a line break or control code shows as an escape.
- The formatter writes `%(asctime)s` in UTC (`time.gmtime`, ISO 8601 with `Z`).
- Usernames with a control character (`str.isprintable()` false) are refused with `invalid` on register and `invalid_credentials` on login, before anything is logged or counted.
- Entries name an account by its username or id, never by address.
