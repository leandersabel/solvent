import hashlib
import time
from pathlib import Path

import pytest

from solvent import db, rates


def test_parse_currencies_keeps_decimals_and_the_day() -> None:
    import json
    from decimal import Decimal

    raw = json.loads(
        '{"date": "2024-01-05", "rates": {"USD": 1.0921, "JPY": 0.00612, "BAD": 0}}',
        parse_float=Decimal,
    )
    assert rates.parse_currencies(raw) == {
        "USD": {"per_eur": "1.0921", "day": "2024-01-05"},
        "JPY": {"per_eur": "0.00612", "day": "2024-01-05"},
    }


def test_parse_metals_reads_the_four_metals() -> None:
    parsed = rates.parse_metals(
        [
            {"date": "2024-01-05", "quote": "XAU", "rate": "0.00048"},
            {"date": "2024-01-04", "quote": "XAG", "rate": 0.04},
            {"date": "2024-01-05", "quote": "CHF", "rate": 0.9},
        ]
    )
    assert set(parsed) == {"XAU", "XAG"}
    assert parsed["XAU"] == {"per_eur": "0.00048", "day": "2024-01-05"}
    assert parsed["XAG"]["day"] == "2024-01-04"


def test_one_failing_source_leaves_the_other(monkeypatch: pytest.MonkeyPatch) -> None:
    def fake(url: str) -> object:
        if "/v1/" in url:
            raise OSError("down")
        return [{"date": "2024-01-05", "quote": "XAU", "rate": "0.0005"}]

    monkeypatch.setattr(rates, "_get", fake)
    assert list(rates.lookup("2024-01-05")) == ["XAU"]


def test_no_answer_is_unavailable_but_an_empty_answer_is_no_rate(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    def down(url: str) -> object:
        raise OSError("down")

    monkeypatch.setattr(rates, "_get", down)
    with pytest.raises(rates.Unavailable):
        rates.lookup("1980-01-01")
    monkeypatch.setattr(rates, "_get", lambda url: [] if "/v2/" in url else {})
    assert rates.lookup("1980-01-01") == {}


def _client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch, role: str = "user"):  # type: ignore[no-untyped-def]
    from solvent.app import create_app

    monkeypatch.setenv("SOLVENT_SECRET", "unit-test-secret-of-at-least-32-chars")
    monkeypatch.setenv("SOLVENT_DB", str(tmp_path / "s.db"))
    client = create_app().test_client()
    conn = db.connect(str(tmp_path / "s.db"))
    conn.execute(
        "INSERT INTO accounts (id, username, salt, auth_hash, wrapped_key, created_at, role) "
        "VALUES ('u1', 'u1', 's', 'h', 'w', 1, ?)",
        (role,),
    )
    conn.execute(
        "INSERT INTO sessions (token_hash, account_id, expires_at) VALUES (?, 'u1', ?)",
        (hashlib.sha256(b"tok").hexdigest(), int(time.time()) + 999),
    )
    client.set_cookie("__Host-solvent_session", "tok")
    return client


def test_route_takes_only_a_date_and_a_session(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    seen: list[str] = []

    def fake(date: str) -> rates.Rates:
        seen.append(date)
        return {"USD": {"per_eur": "1.1", "day": date}}

    monkeypatch.setattr(rates, "lookup", fake)
    client = _client(tmp_path, monkeypatch)
    assert client.get("/api/rates?date=2024-01-05").get_json() == {
        "rates": {"USD": {"per_eur": "1.1", "day": "2024-01-05"}}
    }
    assert seen == ["2024-01-05"]
    assert client.get("/api/rates?date=2024-01-05&unit=USD").status_code == 400
    assert client.get("/api/rates?date=x").status_code == 400
    client.delete_cookie("__Host-solvent_session")
    assert client.get("/api/rates?date=2024-01-05").status_code == 401


def test_route_answers_502_when_no_source_answers(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    def down(date: str) -> rates.Rates:
        raise rates.Unavailable

    monkeypatch.setattr(rates, "lookup", down)
    client = _client(tmp_path, monkeypatch)
    assert client.get("/api/rates?date=2024-01-05").status_code == 502
    monkeypatch.setattr(rates, "lookup", lambda date: {})
    assert client.get("/api/rates?date=1980-01-01").get_json() == {"rates": {}}
