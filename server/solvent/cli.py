"""Command line: `solvent serve` and `solvent invite`."""

import argparse
import os
import sys

from werkzeug.serving import WSGIRequestHandler

from . import db, invites
from .app import create_app


class QuietHandler(WSGIRequestHandler):
    """Logs no request line and shows no client address, so nothing here can reveal one."""

    def log_request(self, code: int | str = "-", size: int | str = "-") -> None:
        return None

    def address_string(self) -> str:
        return "-"


def base_url() -> str:
    return os.environ.get("SOLVENT_BASE_URL", "http://localhost:8000").rstrip("/")


def main() -> None:
    parser = argparse.ArgumentParser(prog="solvent")
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("serve", help="run the server")
    sub.add_parser("admin", help="print the invite link of the first administrator")
    inv = sub.add_parser("invite", help="print an invite link")
    inv.add_argument("--expires-in", type=int, default=invites.DEFAULT_LIFETIME, metavar="SECONDS")
    args = parser.parse_args()

    path = os.environ.get("SOLVENT_DB", "/data/solvent.db")
    if args.command == "invite":
        conn = db.connect(path)
        token, _ = invites.create(conn, args.expires_in)
        print(f"{base_url()}/#/invite/{token}")
        return
    if args.command == "admin":
        conn = db.connect(path)
        if conn.execute("SELECT 1 FROM accounts WHERE role = 'admin'").fetchone():
            print(
                "No link: an administrator exists. Another one needs an invite from an administrator.",
                file=sys.stderr,
            )
            sys.exit(1)
        token, _ = invites.create(conn, invites.DEFAULT_LIFETIME, "admin")
        print(f"{base_url()}/#/invite/{token}")
        return
    app = create_app()
    host = os.environ.get("SOLVENT_HOST", "127.0.0.1")
    app.run(
        host=host,
        port=int(os.environ.get("SOLVENT_PORT", "8000")),
        threaded=True,
        request_handler=QuietHandler,
    )
