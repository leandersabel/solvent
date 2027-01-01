## Decisions

- Login deletes the session of the presented cookie (if any) before inserting the new one. Other browsers keep theirs.
- Password change inserts a new session row (same expiry rules as a sign-in, copying `seen_restores` from the old row) in place of the old one and sets the new cookie. The other sessions are deleted.
- The cookie name `__Host-` prefix needs `Secure`, path `/` and no `Domain`; `delete_cookie` gets `secure=True`.
- Errors that waitress writes before the app runs bypass Flask. The server is started through a small WSGI-level wrapper plus a waitress error-task subclass/patch so those answers add the same headers from one shared header list.
