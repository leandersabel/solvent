import sqlite3
from pathlib import Path

from solvent import db, invites


def test_invite_is_stored_hashed(tmp_path: Path) -> None:
    path = tmp_path / "s.db"
    token = invites.create(db.connect(str(path)), 3600)
    stored = sqlite3.connect(path).execute("SELECT token_hash FROM invites").fetchone()[0]
    assert token not in stored
