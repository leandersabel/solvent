"""Invite tokens: 256 random bits, stored hashed, single use, expiring."""

import hashlib
import secrets
import sqlite3
import time

DEFAULT_LIFETIME = 7 * 24 * 3600


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def create(conn: sqlite3.Connection, expires_in: int = DEFAULT_LIFETIME) -> str:
    token = secrets.token_urlsafe(32)
    conn.execute(
        "INSERT INTO invites (token_hash, expires_at) VALUES (?, ?)",
        (hash_token(token), int(time.time()) + expires_in),
    )
    return token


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
