import base64
import sqlite3
from pathlib import Path
from typing import Any

import pytest
from flask import Flask
from flask.testing import FlaskClient

from solvent import db, invites
from solvent.app import create_app

H = {"X-Solvent-Request": "1"}


def b64(n: int, fill: int = 1) -> str:
    return base64.b64encode(bytes([fill]) * n).decode()


@pytest.fixture
def env(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    (tmp_path / "static").mkdir()
    (tmp_path / "static" / "index.html").write_text("<p>hi</p>")
    monkeypatch.setenv("SOLVENT_DB", str(tmp_path / "s.db"))
    monkeypatch.setenv("SOLVENT_SECRET", "secret")
    monkeypatch.setenv("SOLVENT_STATIC", str(tmp_path / "static"))
    return tmp_path


@pytest.fixture
def app(env: Path) -> Flask:
    return create_app()


@pytest.fixture
def client(app: Flask) -> FlaskClient:
    return app.test_client()


def new_invite(env: Path, expires_in: int = 3600) -> str:
    return invites.create(db.connect(str(env / "s.db")), expires_in)


def register(
    client: FlaskClient, token: str, username: str = "anna", account: str = "acct-0001", **kw: Any
) -> Any:
    payload = {
        "token": token,
        "username": username,
        "account_id": account,
        "salt": b64(16),
        "auth_key": b64(32),
        "wrapped_key": "wrapped",
        "records": [
            {"id": "settings-1", "type": "settings", "version": 1, "schema_version": 1, "data": "x"}
        ],
    } | kw
    return client.post("/api/register", json=payload, headers=H)


def test_security_headers(client: FlaskClient) -> None:
    resp = client.get("/")
    csp = resp.headers["Content-Security-Policy"]
    assert "unsafe-inline" not in csp and "unsafe-eval" not in csp.replace("wasm-unsafe-eval", "")
    assert "frame-ancestors 'none'" in csp
    assert "Strict-Transport-Security" in resp.headers
    assert resp.headers["Cache-Control"] == "no-store"
    assert "Access-Control-Allow-Origin" not in resp.headers


def test_invite_is_stored_hashed_and_expires(env: Path, client: FlaskClient) -> None:
    token = new_invite(env)
    stored = sqlite3.connect(env / "s.db").execute("SELECT token_hash FROM invites").fetchone()[0]
    assert token not in stored
    assert client.post("/api/invite/check", json={"token": token}, headers=H).json == {
        "valid": True
    }
    expired = new_invite(env, -1)
    assert client.post("/api/invite/check", json={"token": expired}, headers=H).json == {
        "valid": False
    }


def test_invite_is_used_up_once(env: Path, client: FlaskClient) -> None:
    token = new_invite(env)
    assert register(client, token).status_code == 200
    assert register(client, token, "bob", "acct-0002").status_code == 403


def test_taken_username_keeps_invite(env: Path, client: FlaskClient) -> None:
    register(client, new_invite(env))
    token = new_invite(env)
    assert register(client, token, "Anna", "acct-0002").status_code == 409
    assert register(client, token, "bob", "acct-0002").status_code == 200


def test_rejects_malformed_auth_key(env: Path, client: FlaskClient) -> None:
    token = new_invite(env)
    assert register(client, token, auth_key=b64(31)).status_code == 400
    assert register(client, token, auth_key="not base64!").status_code == 400


def test_changing_requests_need_header(client: FlaskClient) -> None:
    assert client.post("/api/logout").status_code == 403


def test_unknown_and_known_usernames_answer_alike(env: Path, client: FlaskClient) -> None:
    register(client, new_invite(env))
    known = client.get("/api/salt?username=anna").json
    unknown = client.get("/api/salt?username=nobody").json
    assert known is not None and unknown is not None and known.keys() == unknown.keys()
    assert client.get("/api/salt?username=nobody").json == unknown
    wrong = client.post("/api/login", json={"username": "anna", "auth_key": b64(32, 2)}, headers=H)
    none = client.post("/api/login", json={"username": "x", "auth_key": b64(32, 2)}, headers=H)
    assert wrong.status_code == none.status_code == 401
    assert wrong.json == none.json


def test_login_and_logout(env: Path, client: FlaskClient) -> None:
    register(client, new_invite(env))
    client.post("/api/logout", headers=H)
    assert client.get("/api/records").status_code == 401
    resp = client.post("/api/login", json={"username": "ANNA", "auth_key": b64(32)}, headers=H)
    assert resp.status_code == 200 and resp.json == {
        "account_id": "acct-0001",
        "wrapped_key": "wrapped",
    }
    cookie = resp.headers["Set-Cookie"]
    assert "HttpOnly" in cookie and "Secure" in cookie and "SameSite=Lax" in cookie
    assert client.get("/api/records").status_code == 200
    client.post("/api/logout", headers=H)
    assert client.get("/api/records").status_code == 401


def test_accounts_cannot_reach_each_others_records(env: Path, app: Flask) -> None:
    a, b = app.test_client(), app.test_client()
    register(a, new_invite(env))
    register(b, new_invite(env), "bob", "acct-0002", records=[])
    assert len(a.get("/api/records").json["records"]) == 1  # type: ignore[index]
    assert b.get("/api/records").json == {"records": []}
    rec = {"id": "settings-1", "type": "settings", "version": 2, "schema_version": 1, "data": "y"}
    assert b.put("/api/records/settings-1", json=rec, headers=H).status_code == 200
    stored = a.get("/api/records").json["records"][0]  # type: ignore[index]
    assert stored["data"] == "x"


def test_records_reject_rollback_and_oversize(env: Path, client: FlaskClient) -> None:
    register(client, new_invite(env))
    rec = {"id": "h-0000001", "type": "holding", "version": 1, "schema_version": 1, "data": "a"}
    assert client.put("/api/records/h-0000001", json=rec, headers=H).status_code == 200
    assert client.put("/api/records/h-0000001", json=rec, headers=H).status_code == 409
    rec["version"], rec["data"] = 2, "a" * (64 * 1024 + 1)
    assert client.put("/api/records/h-0000001", json=rec, headers=H).status_code == 400


def test_secure_delete_is_on(env: Path) -> None:
    conn = db.connect(str(env / "s.db"))
    assert conn.execute("PRAGMA secure_delete").fetchone()[0] == 1


def test_wrong_passwords_are_limited(env: Path, client: FlaskClient) -> None:
    register(client, new_invite(env))
    for _ in range(10):
        bad = client.post(
            "/api/login", json={"username": "anna", "auth_key": b64(32, 2)}, headers=H
        )
        assert bad.status_code == 401
    good = client.post("/api/login", json={"username": "anna", "auth_key": b64(32)}, headers=H)
    assert good.status_code == 429
    assert "Set-Cookie" not in good.headers


def test_invalid_invites_are_limited(client: FlaskClient) -> None:
    for i in range(20):
        assert (
            register(client, "nope", username=f"u{i}", account=f"acct-{i:04d}").status_code == 403
        )
    assert register(client, "nope").status_code == 429
