import sqlite3
from pathlib import Path

from solvent import db, invites


def test_invite_is_stored_hashed(tmp_path: Path) -> None:
    path = tmp_path / "s.db"
    token, _ = invites.create(db.connect(str(path)), 3600)
    stored = sqlite3.connect(path).execute("SELECT token_hash FROM invites").fetchone()[0]
    assert token not in stored


def test_old_database_opens_and_accounts_are_users(tmp_path: Path) -> None:
    path = tmp_path / "old.db"
    old = sqlite3.connect(path)
    old.executescript(
        "CREATE TABLE accounts (id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE, salt TEXT NOT NULL,"
        " auth_hash TEXT NOT NULL, wrapped_key TEXT NOT NULL, created_at INTEGER NOT NULL);"
        "CREATE TABLE invites (token_hash TEXT PRIMARY KEY, expires_at INTEGER NOT NULL, used_at INTEGER);"
        "INSERT INTO accounts VALUES ('a', 'anna', 's', 'h', 'w', 1);"
    )
    old.commit()
    old.close()
    conn = db.connect(str(path))
    assert conn.execute("SELECT role FROM accounts").fetchone()[0] == "user"
    token, _ = invites.create(conn, 3600, "admin")
    assert invites.kind_of(conn, token) == "admin"


def test_open_invites_exclude_used_and_revoked(tmp_path: Path) -> None:
    conn = db.connect(str(tmp_path / "s.db"))
    used, _ = invites.create(conn, 3600)
    _, keep = invites.create(conn, 3600)
    _, gone = invites.create(conn, 3600)
    assert invites.use(conn, used)
    assert invites.revoke(conn, gone)
    assert [i["id"] for i in invites.open_invites(conn)] == [keep]
