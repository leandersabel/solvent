"""Invite tokens: 256 random bits, stored hashed, single use, expiring."""

import hashlib
import secrets
import sqlite3
import time

DEFAULT_LIFETIME = 7 * 24 * 3600


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def create(
    conn: sqlite3.Connection, expires_in: int = DEFAULT_LIFETIME, kind: str = "user"
) -> tuple[str, str]:
    """Returns the token, which is shown once, and the invite's id."""
    token = secrets.token_urlsafe(32)
    invite_id = secrets.token_hex(8)
    now = int(time.time())
    conn.execute(
        "INSERT INTO invites (token_hash, expires_at, kind, id, created_at) VALUES (?, ?, ?, ?, ?)",
        (hash_token(token), now + expires_in, kind, invite_id, now),
    )
    return token, invite_id


def kind_of(conn: sqlite3.Connection, token: str) -> str | None:
    """The kind of a valid invite, or None when it is used, expired or unknown."""
    row = conn.execute(
        "SELECT kind FROM invites WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?",
        (hash_token(token), int(time.time())),
    ).fetchone()
    return str(row["kind"]) if row else None


def open_invites(conn: sqlite3.Connection) -> list[dict[str, object]]:
    rows = conn.execute(
        "SELECT id, expires_at FROM invites WHERE kind = 'user' AND used_at IS NULL "
        "AND expires_at > ? AND id IS NOT NULL ORDER BY created_at",
        (int(time.time()),),
    ).fetchall()
    return [{"id": r["id"], "expires_at": r["expires_at"]} for r in rows]


def revoke(conn: sqlite3.Connection, invite_id: str) -> bool:
    cur = conn.execute(
        "DELETE FROM invites WHERE id = ? AND kind = 'user' AND used_at IS NULL", (invite_id,)
    )
    return cur.rowcount == 1


def is_valid(conn: sqlite3.Connection, token: str) -> bool:
    row = conn.execute(
        "SELECT 1 FROM invites WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?",
        (hash_token(token), int(time.time())),
    ).fetchone()
    return row is not None


def use(conn: sqlite3.Connection, token: str) -> bool:
    """Marks the invite used. Call inside the transaction that creates the account."""
    cur = conn.execute(
        "UPDATE invites SET used_at = ? WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?",
        (int(time.time()), hash_token(token), int(time.time())),
    )
    return cur.rowcount == 1
