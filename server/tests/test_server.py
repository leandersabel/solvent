import json
import sqlite3
from pathlib import Path

import pytest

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

    monkeypatch.setenv("SOLVENT_SECRET", "unit-test-secret-of-at-least-32-chars")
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
    client.set_cookie("__Host-solvent_session", "u1")
    assert client.get("/api/accounts").status_code == 403
    assert client.delete("/api/accounts/a1", headers=hdr).status_code == 403
    client.set_cookie("__Host-solvent_session", "a1")
    assert client.delete("/api/accounts/a1", headers=hdr).status_code == 409
    assert client.delete("/api/accounts/u1", headers=hdr).status_code == 200
    assert conn.execute("SELECT COUNT(*) FROM sessions WHERE account_id = 'u1'").fetchone()[0] == 0
    assert [a["id"] for a in client.get("/api/accounts").get_json()["accounts"]] == ["a1"]


def test_password_change_rewraps_and_ends_other_sessions_and_deletion_cascades(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    import base64
    import hashlib
    import time

    from argon2 import PasswordHasher

    client, conn = _client(tmp_path, monkeypatch)
    old = base64.b64encode(b"o" * 32).decode()
    new = base64.b64encode(b"n" * 32).decode()
    salt = base64.b64encode(b"s" * 16).decode()
    conn.execute(
        "INSERT INTO accounts (id, username, salt, auth_hash, wrapped_key, created_at, role, logins) "
        "VALUES ('u1', 'u1', ?, ?, '', 1, 'user', ?)",
        (salt, PasswordHasher().hash(old), json.dumps([login("a")])),
    )
    conn.execute(
        "INSERT INTO records (account_id, id, type, version, schema_version, data) "
        "VALUES ('u1', 'rec12345', 'holding', 1, 1, 'x')"
    )
    for tok in ("here", "other"):
        conn.execute(
            "INSERT INTO sessions (token_hash, account_id, expires_at) VALUES (?, 'u1', ?)",
            (hashlib.sha256(tok.encode()).hexdigest(), int(time.time()) + 999),
        )
    hdr = {"X-Solvent-Request": "1"}
    client.set_cookie("__Host-solvent_session", "here")
    change = {
        "auth_key": old,
        "new_auth_key": new,
        "new_salt": salt,
        "new_kdf": {"v": 2, "m": 65536, "t": 3, "p": 1},
        "logins": [login("b")],
    }
    wrong = client.post("/api/account/password", json={**change, "auth_key": new}, headers=hdr)
    assert wrong.status_code == 403
    assert json.loads(conn.execute("SELECT logins FROM accounts").fetchone()[0]) == [login("a")]
    weak = {**change, "new_kdf": {"v": 2, "m": 8, "t": 1, "p": 1}}
    assert client.post("/api/account/password", json=weak, headers=hdr).status_code == 400
    assert client.post("/api/account/password", json=change, headers=hdr).status_code == 200
    assert json.loads(conn.execute("SELECT logins FROM accounts").fetchone()[0]) == [login("b")]
    assert conn.execute("SELECT COUNT(*) FROM sessions").fetchone()[0] == 1
    assert client.delete("/api/account", json={"auth_key": old}, headers=hdr).status_code == 403
    assert client.delete("/api/account", json={"auth_key": new}, headers=hdr).status_code == 200
    for table in ("accounts", "records", "sessions"):
        assert conn.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0] == 0


def login(tag: str) -> dict[str, str]:
    return {
        "id": "pw",
        "type": "password",
        "public_key": tag,
        "private_key": tag,
        "vault_key": tag,
    }


def test_replacing_records_is_all_or_nothing(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    import hashlib
    import time

    client, conn = _client(tmp_path, monkeypatch)
    conn.execute(
        "INSERT INTO accounts (id, username, salt, auth_hash, wrapped_key, created_at, role) "
        "VALUES ('u1', 'u1', 's', 'h', 'w', 1, 'user')"
    )
    conn.execute(
        "INSERT INTO sessions (token_hash, account_id, expires_at) VALUES (?, 'u1', ?)",
        (hashlib.sha256(b"here").hexdigest(), int(time.time()) + 999),
    )
    conn.execute(
        "INSERT INTO records (account_id, id, type, version, schema_version, data) "
        "VALUES ('u1', 'old12345', 'holding', 3, 1, 'x')"
    )
    hdr = {"X-Solvent-Request": "1"}
    assert client.put("/api/records", json={"records": []}, headers=hdr).status_code == 401
    client.set_cookie("__Host-solvent_session", "here")

    def rec(rid: str, kind: str = "settings") -> dict[str, object]:
        return {"id": rid, "type": kind, "version": 1, "schema_version": 1, "data": "d"}

    bad = [rec("new12345"), {**rec("new23456", "holding"), "version": 0}]
    assert client.put("/api/records", json={"records": bad}, headers=hdr).status_code == 400
    no_settings = [rec("new12345", "holding")]
    assert client.put("/api/records", json={"records": no_settings}, headers=hdr).status_code == 400
    twice = [rec("new12345"), rec("new12345", "holding")]
    assert client.put("/api/records", json={"records": twice}, headers=hdr).status_code == 400

    def ids() -> list[str]:
        return [r[0] for r in conn.execute("SELECT id FROM records")]

    assert ids() == ["old12345"]
    good = [rec("new12345"), rec("new23456", "holding")]
    assert client.put("/api/records", json={"records": good}, headers=hdr).status_code == 200
    assert sorted(ids()) == ["new12345", "new23456"]
