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


def test_open_invites_name_their_kind(tmp_path: Path) -> None:
    conn = db.connect(str(tmp_path / "s.db"))
    _, admin = invites.create(conn, 3600, "admin")
    assert invites.open_invites(conn)[0]["kind"] == "admin"
    assert invites.revoke(conn, admin)
    assert invites.open_invites(conn) == []


def _client(tmp_path: Path, monkeypatch):  # type: ignore[no-untyped-def]
    from solvent.app import create_app

    monkeypatch.setenv("SOLVENT_SECRET", "s")
    monkeypatch.setenv("SOLVENT_DB", str(tmp_path / "s.db"))
    app = create_app()
    return app.test_client(), db.connect(str(tmp_path / "s.db"))


def test_accounts_need_an_administrator_and_keep_the_last_one(tmp_path: Path, monkeypatch) -> None:  # type: ignore[no-untyped-def]
    import time

    client, conn = _client(tmp_path, monkeypatch)
    for acc, role in (("a1", "admin"), ("u1", "user")):
        conn.execute(
            "INSERT INTO accounts (id, username, salt, auth_hash, wrapped_key, created_at, role) "
            "VALUES (?, ?, 's', 'h', 'w', 1, ?)",
            (acc, acc, role),
        )
        conn.execute(
            "INSERT INTO sessions (token_hash, account_id, expires_at) VALUES (?, ?, ?)",
            (__import__("hashlib").sha256(acc.encode()).hexdigest(), acc, int(time.time()) + 999),
        )
    hdr = {"X-Solvent-Request": "1"}
    client.set_cookie("solvent_session", "u1")
    assert client.get("/api/accounts").status_code == 403
    assert client.delete("/api/accounts/a1", headers=hdr).status_code == 403
    client.set_cookie("solvent_session", "a1")
    assert client.delete("/api/accounts/a1", headers=hdr).status_code == 409
    assert client.delete("/api/accounts/u1", headers=hdr).status_code == 200
    assert conn.execute("SELECT COUNT(*) FROM sessions WHERE account_id = 'u1'").fetchone()[0] == 0
    assert [a["id"] for a in client.get("/api/accounts").get_json()["accounts"]] == ["a1"]
