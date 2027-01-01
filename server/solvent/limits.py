"""Limits on wrong passwords per username and per connection.

Only keyed hashes of usernames and addresses are stored, never the readable values.
"""

import hashlib
import hmac
import ipaddress
import logging
import os
import sqlite3
import time

log = logging.getLogger("solvent")

if not log.handlers:
    _handler = logging.StreamHandler()
    _formatter = logging.Formatter(
        "%(asctime)sZ %(levelname)s solvent: %(message)s", "%Y-%m-%dT%H:%M:%S"
    )
    _formatter.converter = time.gmtime
    _handler.setFormatter(_formatter)
    log.addHandler(_handler)
    log.setLevel(logging.INFO)
    log.propagate = False

USER = "user"
ADDRESS = "address"


def _int(name: str, default: int) -> int:
    try:
        return int(os.environ.get(name, default))
    except ValueError:
        return default


class Settings:
    """Operator settings with the defaults the spec names."""

    def __init__(self) -> None:
        self.user_limit = _int("SOLVENT_USER_LIMIT", 10)
        self.user_window = _int("SOLVENT_USER_WINDOW", 15 * 60)
        self.user_long_limit = _int("SOLVENT_USER_LONG_LIMIT", 20)
        self.user_long_window = _int("SOLVENT_USER_LONG_WINDOW", 60 * 60)
        self.address_limit = _int("SOLVENT_ADDRESS_LIMIT", 30)
        self.address_window = _int("SOLVENT_ADDRESS_WINDOW", 15 * 60)
        self.lock_seconds = _int("SOLVENT_LOCK_SECONDS", 15 * 60)
        self.proxy_networks = parse_networks(os.environ.get("TRUSTED_PROXY_ADDRESSES", ""))
        # Counting proxies means nothing without their addresses, so no addresses trust nobody.
        self.proxy_hops = max(0, _int("TRUSTED_PROXY_HOPS", 1 if self.proxy_networks else 0))
        if not self.proxy_networks:
            self.proxy_hops = 0


Network = ipaddress.IPv4Network | ipaddress.IPv6Network


def parse_networks(raw: str) -> list[Network]:
    """Addresses and networks from a comma list. A bad entry is ignored, so a typo trusts nobody."""
    found: list[Network] = []
    for item in raw.split(","):
        try:
            found.append(ipaddress.ip_network(item.strip(), strict=False))
        except ValueError:
            continue
    return found


def is_trusted(peer: str | None, networks: list[Network]) -> bool:
    try:
        ip = ipaddress.ip_address((peer or "").strip())
    except ValueError:
        return False
    if isinstance(ip, ipaddress.IPv6Address) and ip.ipv4_mapped is not None:
        ip = ip.ipv4_mapped
    return any(ip.version == n.version and ip in n for n in networks)


def subkey(secret: bytes) -> bytes:
    """HKDF-SHA256 (RFC 5869), one output block, so the server secret never keys a stored value."""
    prk = hmac.new(b"\0" * 32, secret, hashlib.sha256).digest()
    return hmac.new(prk, b"solvent/limits" + b"\x01", hashlib.sha256).digest()


def canonical_address(raw: str) -> str | None:
    try:
        ip = ipaddress.ip_address(raw.strip())
    except ValueError:
        return None
    if isinstance(ip, ipaddress.IPv6Address):
        if ip.ipv4_mapped is not None:
            return str(ip.ipv4_mapped)
        return str(ipaddress.ip_network(f"{ip}/64", strict=False).network_address) + "/64"
    return str(ip)


def client_address(
    peer: str | None, forwarded: str | None, hops: int, trusted: list[Network] | None = None
) -> str:
    """The TCP peer, or the Nth entry from the right of X-Forwarded-For when the peer is a trusted proxy."""
    if hops > 0 and forwarded and is_trusted(peer, trusted or []):
        parts = [p for p in forwarded.split(",")]
        if len(parts) >= hops:
            found = canonical_address(parts[-hops])
            if found:
                return found
    return canonical_address(peer or "") or (peer or "")


def event(message: str, *names: object) -> None:
    """Writes one security entry. Every name is written escaped, so none can forge a line."""
    log.info(message + " %r" * len(names), *names)


class ForwardedWarning:
    """Warns at most once a minute that a forwarded header came from a connection nobody trusts."""

    def __init__(self) -> None:
        self.last = 0.0

    def check(self, peer: str | None, forwarded: str | None, settings: Settings) -> None:
        if not forwarded or (settings.proxy_hops > 0 and is_trusted(peer, settings.proxy_networks)):
            return
        now = time.monotonic()
        if self.last and now - self.last < 60:
            return
        self.last = now
        log.warning("forwarded header from a connection that is not a trusted proxy was ignored")


def _quoted(value: str) -> str:
    """Quotes a value with every control character escaped so it cannot forge log lines."""
    # repr already escapes line breaks; the replaces state it in a form the code scanner knows.
    return repr(value).replace("\r", "").replace("\n", "")


class Limiter:
    def __init__(self, conn: sqlite3.Connection, secret: bytes, settings: Settings) -> None:
        self.conn = conn
        self.key = subkey(secret)
        self.s = settings

    def digest(self, value: str) -> str:
        return hmac.new(self.key, value.encode(), hashlib.sha256).digest()[:16].hex()

    def _count(self, scope: str, key: str, window: int, now: int) -> tuple[int, int]:
        count, oldest = self.conn.execute(
            "SELECT COUNT(*), MIN(at) FROM failures WHERE scope = ? AND key = ? AND at > ?",
            (scope, key, now - window),
        ).fetchone()
        return count, oldest or 0

    def retry_after(self, username: str, address: str) -> int | None:
        """Seconds until sign-in can be tried again, or None when it is allowed."""
        now = int(time.time())
        waits: list[int] = []
        ukey, akey = self.digest("user:" + username), self.digest("address:" + address)
        for scope, key in ((USER, ukey), (ADDRESS, akey)):
            row = self.conn.execute(
                "SELECT until FROM locks WHERE scope = ? AND key = ? AND until > ?",
                (scope, key, now),
            ).fetchone()
            if row:
                waits.append(row["until"] - now)
        count, oldest = self._count(USER, ukey, self.s.user_window, now)
        if count >= self.s.user_limit:
            waits.append(oldest + self.s.user_window - now)
        return max(1, *waits) if waits else None

    def fail(self, username: str, address: str) -> None:
        now = int(time.time())
        for scope, value, window, limit in (
            (USER, "user:" + username, self.s.user_long_window, self.s.user_long_limit),
            (ADDRESS, "address:" + address, self.s.address_window, self.s.address_limit),
        ):
            key = self.digest(value)
            self.conn.execute(
                "INSERT INTO failures (scope, key, at) VALUES (?, ?, ?)", (scope, key, now)
            )
            count, _ = self._count(scope, key, window, now)
            if count >= limit:
                self.conn.execute(
                    "INSERT OR REPLACE INTO locks (scope, key, until) VALUES (?, ?, ?)",
                    (scope, key, now + self.s.lock_seconds),
                )
                if scope == USER:
                    log.warning("sign-in locked for username %s", _quoted(username))
                else:
                    log.warning("sign-in locked for a connection")
        # The 10-in-15 limit has no lock row: it is a sliding count. Log when it is first reached.
        ukey = self.digest("user:" + username)
        count, _ = self._count(USER, ukey, self.s.user_window, now)
        long_count, _ = self._count(USER, ukey, self.s.user_long_window, now)
        if count == self.s.user_limit and long_count < self.s.user_long_limit:
            log.warning("sign-in locked for username %s", _quoted(username))

    def sweep(self) -> None:
        """Deletes every trace that no limit needs any more."""
        now = int(time.time())
        user_keep = max(self.s.user_window, self.s.user_long_window)
        self.conn.execute(
            "DELETE FROM failures WHERE (scope = ? AND at <= ?) OR (scope = ? AND at <= ?)",
            (USER, now - user_keep, ADDRESS, now - self.s.address_window),
        )
        self.conn.execute("DELETE FROM locks WHERE until <= ?", (now,))
