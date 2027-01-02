"""Market rates for the browser. The server asks free public sources, so they see the server and not the person."""

import json
import os
import urllib.error
import urllib.request
from decimal import Decimal, InvalidOperation
from typing import Any

from .limits import event

# The operator, and the tests, can point the lookups at other sources.
CURRENCIES_URL = os.environ.get(
    "SOLVENT_CURRENCIES_URL", "https://api.frankfurter.dev/v1/{date}?base=EUR"
)
METALS_URL = os.environ.get(
    "SOLVENT_METALS_URL",
    "https://api.frankfurter.dev/v2/rates?date={date}&base=EUR&quotes=XAU,XAG,XPT,XPD",
)
METALS = ("XAU", "XAG", "XPT", "XPD")
TIMEOUT = 8

Rates = dict[str, dict[str, str]]


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    """A redirect could send the server to any address, so it counts as a failed source."""

    def redirect_request(self, *args: Any, **kwargs: Any) -> None:
        return None


_opener = urllib.request.build_opener(_NoRedirect)
MAX_EXPONENT = 30


def _get(url: str) -> Any:
    request = urllib.request.Request(url, headers={"User-Agent": "solvent"})
    with _opener.open(request, timeout=TIMEOUT) as resp:  # nosec B310
        return json.loads(resp.read(1_000_000), parse_float=Decimal)


def _plain(value: object) -> str | None:
    """A positive number as a plain decimal string, or None."""
    try:
        number = Decimal(str(value))
    except InvalidOperation:
        return None
    if not number.is_finite() or number <= 0:
        return None
    if abs(number.adjusted()) > MAX_EXPONENT:
        raise ValueError("rate out of range")
    return format(number.normalize(), "f")


def parse_currencies(data: Any) -> Rates:
    """Frankfurter: amount of each currency per 1 EUR, with the day of the figure."""
    out: Rates = {}
    day = data.get("date")
    for code, value in (data.get("rates") or {}).items():
        plain = _plain(value)
        if plain and isinstance(day, str):
            out[str(code).upper()] = {"per_eur": plain, "day": day}
    return out


def parse_metals(data: Any) -> Rates:
    """Frankfurter v2: a list of quotes, troy ounces of each metal per 1 EUR, each with its day."""
    out: Rates = {}
    if not isinstance(data, list):
        raise TypeError("unexpected answer")
    for item in data:
        code = str(item.get("quote", "")).upper()
        day = item.get("date")
        plain = _plain(item.get("rate"))
        if code in METALS and plain and isinstance(day, str):
            out[code] = {"per_eur": plain, "day": day}
    return out


def _reason(exc: BaseException) -> str:
    reason = getattr(exc, "reason", None)
    return type(reason).__name__ + ": " + str(reason) if reason else str(exc)


class Unavailable(Exception):
    """No source answered."""


def lookup(date: str) -> Rates:
    """Every rate the sources know for a date. A source that fails leaves its rates out.

    Raises Unavailable when no source answered. An empty result then means no rate exists."""
    out: Rates = {}
    answered = False
    for url, parse in ((CURRENCIES_URL, parse_currencies), (METALS_URL, parse_metals)):
        try:
            out.update(parse(_get(url.format(date=date))))
            answered = True
        except (OSError, ValueError, TypeError, AttributeError) as exc:
            event("rate lookup failed", type(exc).__name__, _reason(exc))
            continue
    if not answered:
        raise Unavailable
    return out
