"""SQLite storage. The server holds only encrypted vault contents."""

import sqlite3
from pathlib import Path

SCHEMA = """
CREATE TABLE IF NOT EXISTS invites (
  token_hash TEXT PRIMARY KEY,
  expires_at INTEGER NOT NULL,
  used_at INTEGER,
  kind TEXT NOT NULL DEFAULT 'user',
  id TEXT,
  created_at INTEGER
);
CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  salt TEXT NOT NULL,
  auth_hash TEXT NOT NULL,
  wrapped_key TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  role TEXT NOT NULL DEFAULT 'user'
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  last_seen_at INTEGER
);
CREATE TABLE IF NOT EXISTS records (
  account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  id TEXT NOT NULL,
  type TEXT NOT NULL,
  version INTEGER NOT NULL,
  schema_version INTEGER NOT NULL,
  data TEXT NOT NULL,
  PRIMARY KEY (account_id, id)
);
CREATE TABLE IF NOT EXISTS failures (
  scope TEXT NOT NULL,
  key TEXT NOT NULL,
  at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS failures_by_key ON failures (scope, key, at);
CREATE TABLE IF NOT EXISTS locks (
  scope TEXT NOT NULL,
  key TEXT NOT NULL,
  until INTEGER NOT NULL,
  PRIMARY KEY (scope, key)
);
"""


def connect(path: str) -> sqlite3.Connection:
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(path, isolation_level=None, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA secure_delete = ON")
    conn.execute("PRAGMA foreign_keys = ON")
    conn.executescript(SCHEMA)
    upgrade(conn)
    return conn


def upgrade(conn: sqlite3.Connection) -> None:
    """Adds the columns that databases made by older versions lack."""
    for table, column, ddl in (
        ("accounts", "role", "role TEXT NOT NULL DEFAULT 'user'"),
        ("invites", "kind", "kind TEXT NOT NULL DEFAULT 'user'"),
        ("invites", "id", "id TEXT"),
        ("invites", "created_at", "created_at INTEGER"),
        ("sessions", "last_seen_at", "last_seen_at INTEGER"),
        ("accounts", "restores", "restores INTEGER NOT NULL DEFAULT 0"),
        ("sessions", "seen_restores", "seen_restores INTEGER NOT NULL DEFAULT 0"),
        ("accounts", "kdf", "kdf TEXT"),
        ("accounts", "logins", "logins TEXT"),
        ("accounts", "manifest", "manifest TEXT"),
        ("accounts", "manifest_seq", "manifest_seq INTEGER NOT NULL DEFAULT 0"),
    ):
        have = {r["name"] for r in conn.execute(f"PRAGMA table_info({table})")}
        if column not in have:
            conn.execute(f"ALTER TABLE {table} ADD COLUMN {ddl}")
    conn.execute("CREATE UNIQUE INDEX IF NOT EXISTS invites_by_id ON invites (id)")
