import io
from types import SimpleNamespace
from typing import Any

import pytest

from solvent import tls
from solvent.app import SAFE_HEADERS


def test_server_written_answers_carry_the_safety_headers() -> None:
    out = io.BytesIO()
    req: Any = SimpleNamespace(
        server=SimpleNamespace(protocol="HTTP/1.1"), conn=SimpleNamespace(wfile=out)
    )
    tls.SafeRequest.simple_response(req, "431 Request Header Fields Too Large", "too big")
    head = out.getvalue().decode().split("\r\n\r\n")[0]
    for name, value in SAFE_HEADERS.items():
        assert f"{name}: {value}" in head


def test_both_ways_at_once_is_refused(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("SOLVENT_TLS_CERT", "c")
    monkeypatch.setenv("SOLVENT_TLS_KEY", "k")
    monkeypatch.setenv("SOLVENT_ACME_DOMAIN", "example.org")
    with pytest.raises(SystemExit):
        tls.read_settings()
