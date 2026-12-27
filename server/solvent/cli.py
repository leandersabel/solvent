"""Command line: `solvent serve` and `solvent invite`."""

import argparse
import os

from werkzeug.serving import WSGIRequestHandler

from . import db, invites
from .app import create_app


class QuietHandler(WSGIRequestHandler):
    """Logs no request line and shows no client address, so nothing here can reveal one."""

    def log_request(self, code: int | str = "-", size: int | str = "-") -> None:
        return None

    def address_string(self) -> str:
        return "-"


def main() -> None:
    parser = argparse.ArgumentParser(prog="solvent")
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("serve", help="run the server")
    inv = sub.add_parser("invite", help="print an invite link")
    inv.add_argument("--expires-in", type=int, default=invites.DEFAULT_LIFETIME, metavar="SECONDS")
    args = parser.parse_args()

    path = os.environ.get("SOLVENT_DB", "/data/solvent.db")
    if args.command == "invite":
        conn = db.connect(path)
        token = invites.create(conn, args.expires_in)
        base = os.environ.get("SOLVENT_BASE_URL", "http://localhost:8000").rstrip("/")
        print(f"{base}/#/invite/{token}")
        return
    app = create_app()
    host = os.environ.get("SOLVENT_HOST", "127.0.0.1")
    app.run(
        host=host,
        port=int(os.environ.get("SOLVENT_PORT", "8000")),
        threaded=True,
        request_handler=QuietHandler,
    )
