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
    _handler.setFormatter(logging.Formatter("%(levelname)s solvent: %(message)s"))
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
        self.proxy_hops = max(0, _int("TRUSTED_PROXY_HOPS", 0))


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


def client_address(peer: str | None, forwarded: str | None, hops: int) -> str:
    """The TCP peer, or the Nth entry from the right of X-Forwarded-For when N proxies are trusted."""
    if hops > 0 and forwarded:
        parts = [p for p in forwarded.split(",")]
        if len(parts) >= hops:
            found = canonical_address(parts[-hops])
            if found:
                return found
    return canonical_address(peer or "") or (peer or "")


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
                    log.warning("sign-in locked for username %s", username)
                else:
                    log.warning("sign-in locked for a connection")
        # The 10-in-15 limit has no lock row: it is a sliding count. Log when it is first reached.
        ukey = self.digest("user:" + username)
        count, _ = self._count(USER, ukey, self.s.user_window, now)
        long_count, _ = self._count(USER, ukey, self.s.user_long_window, now)
        if count == self.s.user_limit and long_count < self.s.user_long_limit:
            log.warning("sign-in locked for username %s", username)

    def sweep(self) -> None:
        """Deletes every trace that no limit needs any more."""
        now = int(time.time())
        user_keep = max(self.s.user_window, self.s.user_long_window)
        self.conn.execute(
            "DELETE FROM failures WHERE (scope = ? AND at <= ?) OR (scope = ? AND at <= ?)",
            (USER, now - user_keep, ADDRESS, now - self.s.address_window),
        )
        self.conn.execute("DELETE FROM locks WHERE until <= ?", (now,))
