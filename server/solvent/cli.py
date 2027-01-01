"""Command line: `solvent serve` and `solvent invite`."""

import argparse
import logging
import os
import sys
from pathlib import Path
from typing import Any

from waitress import serve
from waitress.channel import HTTPChannel
from waitress.task import ErrorTask

from . import db, invites, tls
from .app import BODY_ALL_RECORDS, SAFE_HEADERS, create_app


class SafeErrorTask(ErrorTask):
    """An answer the server writes itself, such as 400 or 431, with the safety headers."""

    def execute(self) -> None:
        headers: Any = self.response_headers
        headers.extend(SAFE_HEADERS.items())
        super().execute()


HTTPChannel.error_task_class = SafeErrorTask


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
    if not os.environ.get("SOLVENT_SECRET"):
        sys.exit("SOLVENT_SECRET must be set: create one with `openssl rand -base64 32`.")
    tls_settings = tls.read_settings()
    app = create_app()
    if tls_settings.enabled:
        tls.serve(
            app,
            os.environ.get("SOLVENT_HOST", "127.0.0.1"),
            int(os.environ.get("SOLVENT_PORT", "8000")),
            tls_settings,
            Path(path).parent,
        )
        return
    # Under a flood waitress warns on almost every request, which fills the log and slows the server.
    logging.getLogger("waitress.queue").setLevel(logging.ERROR)
    # One process with threads. The server writes no access log, so no client address is kept.
    serve(
        app,
        host=os.environ.get("SOLVENT_HOST", "127.0.0.1"),
        port=int(os.environ.get("SOLVENT_PORT", "8000")),
        threads=4,
        # The largest body is saving all records of an account.
        max_request_body_size=BODY_ALL_RECORDS,
        ident=None,
        # Solvent reads X-Forwarded-For itself, and only for as many proxies as it is told to trust.
        clear_untrusted_proxy_headers=False,
    )
