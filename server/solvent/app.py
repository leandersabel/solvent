"""The Flask app. It stores and serves encrypted records and never sees a password."""

import base64
import binascii
import hashlib
import hmac
import json
import os
import re
import secrets
import sqlite3
import threading
import time
from pathlib import Path
from typing import Any

from argon2 import PasswordHasher
from argon2.exceptions import VerificationError
from flask import Flask, Response, g, jsonify, request, send_from_directory

from . import db, invites, limits, rates

SESSION_LIFETIME = 12 * 3600
MIN_SECRET = 32
# A sign-in that makes no request for this long ends. A missing time counts as just used.
SESSION_IDLE = 30 * 60
COOKIE = "__Host-solvent_session"
MAX_RECORD = 64 * 1024
MAX_RECORDS = 50_000
MAX_VERSION = 2**53 - 1
MAX_ACCOUNT_BYTES = 32 * 1024 * 1024
# Request bodies: most routes need a few fields, saving records needs more.
BODY_DEFAULT = 16 * 1024
# Saving or deleting a record carries the whole list of records of the vault.
MAX_MANIFEST = 6 * 1024 * 1024
BODY_MANIFEST = 8 * 1024 * 1024
BODY_REGISTER = 1024 * 1024
BODY_ALL_RECORDS = 48 * 1024 * 1024
RATE_LOOKUPS = 2
RATE_TTL = 3600
RATE_FAILED_TTL = 60
RATE_CACHE_SIZE = 256
ATTEMPT_WINDOW = 15 * 60
VERIFY_SLOTS = 4
VERIFY_WAIT = 10
SWEEP_EVERY = 10
RECORD_TYPES = {"settings", "holding", "value", "rate", "dimension"}
DATE_PATTERN = re.compile(r"^\d{4}-\d{2}-\d{2}$")
ID_PATTERN = re.compile(r"^[A-Za-z0-9-]{8,64}$")
CSP = (
    "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; "
    "img-src 'self'; font-src 'self'; connect-src 'self'; worker-src 'self'; "
    "base-uri 'none'; form-action 'self'; frame-ancestors 'none'"
)

# Sent with every answer, also those the built-in server writes itself.
SAFE_HEADERS = {
    "Content-Security-Policy": CSP,
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
}

Json = dict[str, Any]

# The protection of accounts made before it was recorded: the password is used as typed.
EARLIER_KDF = {"v": 2, "m": 65536, "t": 3, "p": 1}
CURRENT_KDF = {"v": 2, "m": 65536, "t": 3, "p": 1}
KDF_BOUNDS = {"m": (65536, 1048576), "t": (3, 16), "p": (1, 4)}
MAX_LOGINS = 8
MAX_SESSIONS = 10
MAX_LOGINS_BYTES = 8192


def _valid_kdf(kdf: object) -> Json | None:
    """The settings as the browser sends them, or None when they are weak, huge or malformed."""
    if not isinstance(kdf, dict) or set(kdf) != {"v", "m", "t", "p"} or kdf["v"] != 2:
        return None
    for name, (low, high) in KDF_BOUNDS.items():
        value = kdf[name]
        if isinstance(value, bool) or not isinstance(value, int) or not low <= value <= high:
            return None
    return {key: kdf[key] for key in ("v", "m", "t", "p")}


def _valid_logins(logins: object) -> list[Json] | None:
    """A list of ways to sign in, each made of short text fields."""
    if not isinstance(logins, list) or not 1 <= len(logins) <= MAX_LOGINS:
        return None
    fields = {"id", "type", "public_key", "private_key", "vault_key"}
    seen: set[str] = set()
    for login in logins:
        if (
            not isinstance(login, dict)
            or set(login) != fields
            or not all(isinstance(login[f], str) and 0 < len(login[f]) <= 2048 for f in fields)
            or login["type"] != "password"
            or login["id"] in seen
        ):
            return None
        seen.add(login["id"])
    if len(json.dumps(logins)) > MAX_LOGINS_BYTES:
        return None
    return logins


def _stored_kdf(raw: str | None) -> Json:
    return json.loads(raw) if raw else dict(EARLIER_KDF)


def _stored_logins(raw: str | None) -> list[Json] | None:
    return json.loads(raw) if raw else None


def _b64_exact(value: object, size: int | None = None) -> bytes | None:
    """Strict base64, optionally of an exact length."""
    if not isinstance(value, str) or len(value) > 4096:
        return None
    try:
        raw = base64.b64decode(value, validate=True)
    except binascii.Error, ValueError:
        return None
    if base64.b64encode(raw).decode() != value or (size is not None and len(raw) != size):
        return None
    return raw


def _hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def create_app() -> Flask:
    app = Flask(__name__, static_folder=None)
    app.config["MAX_CONTENT_LENGTH"] = BODY_ALL_RECORDS
    secret = os.environ.get("SOLVENT_SECRET", "")
    if not secret:
        raise RuntimeError("SOLVENT_SECRET must be set")
    if len(secret) < MIN_SECRET:
        raise RuntimeError(
            f"SOLVENT_SECRET must be a random string of at least {MIN_SECRET} characters: "
            "try `openssl rand -base64 32`"
        )
    secret_key = secret.encode()
    conn = db.connect(os.environ.get("SOLVENT_DB", "/data/solvent.db"))
    static = Path(os.environ.get("SOLVENT_STATIC", "/app/static")).resolve()
    hasher = PasswordHasher()
    decoy = hasher.hash("decoy")

    settings = limits.Settings()
    limiter = limits.Limiter(conn, secret_key, settings)
    forwarded_warning = limits.ForwardedWarning()

    @app.before_request
    def warn_untrusted_forwarded() -> None:
        forwarded_warning.check(
            request.remote_addr, request.headers.get("X-Forwarded-For"), settings
        )

    limiter.sweep()
    # Every verification, real or decoy, waits for one of a few slots.
    slots = threading.BoundedSemaphore(VERIFY_SLOTS)

    # Fewer lookups at once than the server has threads, so some always serve other requests.
    lookups = threading.BoundedSemaphore(RATE_LOOKUPS)
    rate_cache: dict[str, tuple[float, rates.Rates | None]] = {}

    def too_many(wait: int) -> tuple[Response, int]:
        resp, status = error("too_many_attempts", 429)
        resp.headers["Retry-After"] = str(min(wait, settings.lock_seconds, ATTEMPT_WINDOW))
        return resp, status

    def error(message: str, status: int) -> tuple[Response, int]:
        return jsonify({"error": message}), status

    def fake_salt(username: str) -> str:
        digest = hmac.new(secret_key, b"salt:" + username.encode(), hashlib.sha256).digest()
        return base64.b64encode(digest[:16]).decode()

    # One connection serves all threads, so requests take turns.
    turn = threading.Lock()

    @app.before_request
    def take_turn() -> None:
        turn.acquire()
        g.holds_turn = True

    @app.teardown_request
    def give_turn(_exc: BaseException | None) -> None:
        # A request that failed halfway must not leave its writes pending for the next one.
        try:
            if conn.in_transaction:
                conn.execute("ROLLBACK")
        finally:
            if g.pop("holds_turn", False):
                turn.release()

    def sweeper() -> None:
        while True:
            time.sleep(SWEEP_EVERY)
            with turn:
                limiter.sweep()

    threading.Thread(target=sweeper, daemon=True).start()

    def verify(stored: str, candidate: str) -> bool | None:
        """Checks a password behind the slots. None means no slot became free in time."""
        # Give the turn back while waiting and hashing, so other requests go on.
        turn.release()
        try:
            if not slots.acquire(timeout=VERIFY_WAIT):
                return None
            try:
                hasher.verify(stored, candidate)
                return True
            except VerificationError:
                return False
            finally:
                slots.release()
        finally:
            turn.acquire()

    @app.errorhandler(413)
    def too_large(_exc: Exception) -> tuple[Response, int]:
        return error("too_large", 413)

    def hash_password(plain: str) -> str | None:
        """Hashes behind the slots without holding the turn. None means no slot became free."""
        turn.release()
        try:
            if not slots.acquire(timeout=VERIFY_WAIT):
                return None
            try:
                return hasher.hash(plain)
            finally:
                slots.release()
        finally:
            turn.acquire()

    def body_limit() -> int:
        if request.method == "PUT" and request.path == "/api/records":
            return BODY_ALL_RECORDS if current_account() else BODY_DEFAULT
        saves = request.path.startswith("/api/records/") or request.path == "/api/manifest"
        if saves and request.method in ("PUT", "DELETE"):
            return BODY_MANIFEST if current_account() else BODY_DEFAULT
        if request.method == "POST" and request.path == "/api/register":
            return BODY_REGISTER
        return BODY_DEFAULT

    @app.before_request
    def guard() -> tuple[Response, int] | None:
        request.max_content_length = body_limit()
        if (request.content_length or 0) > request.max_content_length:
            return error("too_large", 413)
        changes = request.path.startswith("/api/") and request.method not in ("GET", "HEAD")
        if changes and request.headers.get("X-Solvent-Request") != "1":
            limits.event(
                "request refused for a missing request header", request.method, request.path
            )
            return error("forbidden", 403)
        return None

    @app.after_request
    def headers(resp: Response) -> Response:
        for name, value in SAFE_HEADERS.items():
            resp.headers[name] = value
        if request.path == "/" or request.path.startswith("/api/"):
            resp.headers["Cache-Control"] = "no-store"
        return resp

    def current_account() -> str | None:
        token = request.cookies.get(COOKIE)
        if not token:
            return None
        now = int(time.time())
        row = conn.execute(
            "SELECT account_id FROM sessions WHERE token_hash = ? AND expires_at > ?"
            " AND COALESCE(last_seen_at, ?) > ?",
            (_hash(token), now, now, now - SESSION_IDLE),
        ).fetchone()
        if row is None:
            return None
        conn.execute(
            "UPDATE sessions SET last_seen_at = ? WHERE token_hash = ?", (now, _hash(token))
        )
        return str(row["account_id"])

    def current_role(account_id: str) -> str:
        row = conn.execute("SELECT role FROM accounts WHERE id = ?", (account_id,)).fetchone()
        return str(row["role"]) if row else "user"

    def vault_owner(
        allow_admin: bool = False,
    ) -> tuple[str | None, tuple[Response, int] | None]:
        """The signed-in account, or the refusal for none or, unless allowed, for an administrator."""
        account = current_account()
        if account is None:
            return None, error("unauthorized", 401)
        if current_role(account) == "admin":
            if allow_admin:
                return account, None
            limits.event("request refused for a missing right", request.method, request.path)
            return None, error("no_vault", 403)
        # A tab says which vault it has open. Another sign-in may have replaced this one.
        claimed = request.headers.get("X-Solvent-Account")
        if claimed is not None and claimed != account:
            return None, error("wrong_account", 409)
        return account, None

    def start_session(resp: Response, account_id: str) -> None:
        """Ends the sign-in this browser presents and starts one with a new token."""
        old = request.cookies.get(COOKIE)
        if old:
            conn.execute("DELETE FROM sessions WHERE token_hash = ?", (_hash(old),))
        # An account holds a limited number of sign-ins: the one unused longest makes room.
        conn.execute(
            "DELETE FROM sessions WHERE token_hash IN (SELECT token_hash FROM sessions"
            " WHERE account_id = ? ORDER BY COALESCE(last_seen_at, 0) DESC LIMIT -1 OFFSET ?)",
            (account_id, MAX_SESSIONS - 1),
        )
        token = secrets.token_urlsafe(32)
        conn.execute(
            "INSERT INTO sessions (token_hash, account_id, expires_at, last_seen_at, seen_restores)"
            " VALUES (?, ?, ?, ?, (SELECT restores FROM accounts WHERE id = ?))",
            (
                _hash(token),
                account_id,
                int(time.time()) + SESSION_LIFETIME,
                int(time.time()),
                account_id,
            ),
        )
        resp.set_cookie(
            COOKIE,
            token,
            max_age=SESSION_LIFETIME,
            httponly=True,
            secure=True,
            samesite="Lax",
            path="/",
        )

    def see_restores(account: str) -> None:
        """Marks that this sign-in has loaded the records as they are now."""
        conn.execute(
            "UPDATE sessions SET seen_restores = (SELECT restores FROM accounts WHERE id = ?)"
            " WHERE token_hash = ?",
            (account, _hash(request.cookies.get(COOKIE, ""))),
        )

    def outdated(account: str) -> bool:
        """Whether a restore happened since this sign-in loaded the records.

        Versions cannot tell: a restore resets them, and an outdated device may
        add records the restore removed.
        """
        row = conn.execute(
            "SELECT 1 FROM sessions s JOIN accounts a ON a.id = s.account_id"
            " WHERE s.token_hash = ? AND s.seen_restores != a.restores AND a.id = ?",
            (_hash(request.cookies.get(COOKIE, "")), account),
        ).fetchone()
        return row is not None

    def body() -> Json | None:
        data = request.get_json(silent=True)
        return data if isinstance(data, dict) else None

    def valid_record(rec: object) -> Json | None:
        if not isinstance(rec, dict):
            return None
        ok = (
            isinstance(rec.get("id"), str)
            and ID_PATTERN.match(rec["id"])
            and rec.get("type") in RECORD_TYPES
            and isinstance(rec.get("version"), int)
            and not isinstance(rec.get("version"), bool)
            and 1 <= rec["version"] <= MAX_VERSION
            and isinstance(rec.get("schema_version"), int)
            and not isinstance(rec.get("schema_version"), bool)
            and isinstance(rec.get("data"), str)
            and len(rec["data"].encode()) <= MAX_RECORD
        )
        return rec if ok else None

    def valid_manifest(raw: object, *, base: bool = True) -> Json | None:
        """The encrypted list of records, with the counter it was made from."""
        if not isinstance(raw, dict):
            return None
        data = raw.get("data")
        seq = raw.get("base")
        ok = isinstance(data, str) and 0 < len(data) <= MAX_MANIFEST
        if base:
            ok = ok and isinstance(seq, int) and not isinstance(seq, bool) and seq >= 0
        return raw if ok else None

    def store_manifest(account: str, manifest: Json) -> bool:
        """Stores the list inside the open transaction. False when it was made from an older one."""
        cur = conn.execute(
            "UPDATE accounts SET manifest = ?, manifest_seq = manifest_seq + 1"
            " WHERE id = ? AND manifest_seq = ?",
            (manifest["data"], account, manifest["base"]),
        )
        return cur.rowcount == 1

    @app.post("/api/salt")
    def salt() -> tuple[Response, int] | Response:
        data = body() or {}
        name = data.get("username")
        username = name.strip().lower()[:64] if isinstance(name, str) else ""
        row = conn.execute(
            "SELECT salt, kdf FROM accounts WHERE username = ?", (username,)
        ).fetchone()
        if row is None:
            return jsonify({"salt": fake_salt(username), "kdf": CURRENT_KDF})
        # An account of an earlier version looks like any other: the browser does not need its version to sign in.
        kdf = {**_stored_kdf(row["kdf"]), "v": CURRENT_KDF["v"]}
        return jsonify({"salt": row["salt"], "kdf": kdf})

    @app.post("/api/invite/check")
    def invite_check() -> Response:
        data = body() or {}
        token = data.get("token")
        kind = invites.kind_of(conn, token) if isinstance(token, str) else None
        return jsonify({"valid": kind is not None, "kind": kind})

    @app.post("/api/register")
    def register() -> tuple[Response, int] | Response:
        data = body()
        if data is None:
            return error("invalid", 400)
        username = data.get("username")
        token = data.get("token")
        account_id = data.get("account_id")
        salt_raw = _b64_exact(data.get("salt"), 16)
        auth_key = _b64_exact(data.get("auth_key"), 32)
        kdf = _valid_kdf(data.get("kdf"))
        logins = data.get("logins")
        records = data.get("records")
        manifest = data.get("manifest")
        kind = invites.kind_of(conn, token) if isinstance(token, str) else None
        if kind is None:
            return error("invalid_invite", 403)
        if isinstance(username, str) and not username.isprintable():
            return error("invalid", 400)
        if kind == "admin":
            # An administrator has no vault, so no ways to sign in with a key and no records.
            records = records if records is not None else []
            if logins is not None or records != []:
                return error("invalid", 400)
        if not (
            isinstance(username, str)
            and 1 <= len(username.strip()) <= 64
            and isinstance(token, str)
            and isinstance(account_id, str)
            and ID_PATTERN.match(account_id)
            and salt_raw
            and auth_key
            and kdf is not None
            and isinstance(records, list)
            and len(records) <= 10
            and (manifest is None or valid_manifest(manifest, base=False) is not None)
        ):
            return error("invalid", 400)
        checked = [valid_record(r) for r in records]
        if any(r is None for r in checked):
            return error("invalid", 400)
        role = "admin" if kind == "admin" else "user"
        if role == "user" and _valid_logins(logins) is None:
            return error("invalid", 400)
        name = username.strip().lower()
        auth_hash = hash_password(base64.b64encode(auth_key).decode())
        if auth_hash is None:
            resp, status = error("busy", 503)
            resp.headers["Retry-After"] = "10"
            return resp, status
        conn.execute("BEGIN IMMEDIATE")
        try:
            if conn.execute("SELECT 1 FROM accounts WHERE username = ?", (name,)).fetchone():
                conn.execute("ROLLBACK")
                return error("username_taken", 409)
            if not invites.use(conn, token):
                conn.execute("ROLLBACK")
                return error("invalid_invite", 403)
            conn.execute(
                "INSERT INTO accounts"
                " (id, username, salt, auth_hash, wrapped_key, created_at, role, kdf, logins) "
                "VALUES (?, ?, ?, ?, '', ?, ?, ?, ?)",
                (
                    account_id,
                    name,
                    data["salt"],
                    auth_hash,
                    int(time.time()),
                    role,
                    json.dumps(kdf),
                    json.dumps(logins) if role == "user" else None,
                ),
            )
            for r in checked:
                assert r is not None
                conn.execute(
                    "INSERT INTO records (account_id, id, type, version, schema_version, data) "
                    "VALUES (?, ?, ?, ?, ?, ?)",
                    (account_id, r["id"], r["type"], r["version"], r["schema_version"], r["data"]),
                )
            if manifest is not None:
                conn.execute(
                    "UPDATE accounts SET manifest = ?, manifest_seq = 1 WHERE id = ?",
                    (manifest["data"], account_id),
                )
            conn.execute("COMMIT")
            limits.event("invite used", kind)
            limits.event("account created", name, role)
        except sqlite3.IntegrityError:
            conn.execute("ROLLBACK")
            return error("username_taken", 409)
        resp = jsonify({"account_id": account_id, "role": role})
        start_session(resp, account_id)
        return resp

    @app.post("/api/login")
    def login() -> tuple[Response, int] | Response:
        data = body() or {}
        username = data.get("username")
        key = _b64_exact(data.get("auth_key"), 32)
        if not isinstance(username, str) or key is None:
            return error("invalid_credentials", 401)
        name = username.strip().lower()[:64]
        address = limits.client_address(
            request.remote_addr,
            request.headers.get("X-Forwarded-For"),
            settings.proxy_hops,
            settings.proxy_networks,
        )
        wait = limiter.retry_after(name, address)
        if wait is not None:
            return too_many(wait)
        row = conn.execute(
            "SELECT id, auth_hash, wrapped_key, role, logins FROM accounts WHERE username = ?",
            (name,),
        ).fetchone()
        checked = verify(row["auth_hash"] if row else decoy, base64.b64encode(key).decode())
        if checked is None:
            resp, status = error("busy", 503)
            resp.headers["Retry-After"] = "10"
            return resp, status
        # Parallel guesses passed the first check while others were hashing.
        # Look again now that this request holds the turn, so none gets an answer past the limit.
        wait = limiter.retry_after(name, address)
        if wait is not None:
            return too_many(wait)
        if not checked or row is None:
            limiter.fail(name, address)
            limits.event("sign-in failed for username", name)
            return error("invalid_credentials", 401)
        limits.event("sign-in succeeded for username", name)
        resp = jsonify(
            {
                "account_id": row["id"],
                "wrapped_key": row["wrapped_key"],
                "logins": _stored_logins(row["logins"]),
                "role": row["role"],
            }
        )
        start_session(resp, row["id"])
        return resp

    @app.post("/api/logout")
    def logout() -> Response:
        token = request.cookies.get(COOKIE)
        if token:
            conn.execute("DELETE FROM sessions WHERE token_hash = ?", (_hash(token),))
        resp = jsonify({})
        resp.delete_cookie(COOKIE, path="/", secure=True, httponly=True, samesite="Lax")
        return resp

    def prove_password(account: str, data: Json) -> tuple[Response, int] | None:
        """Checks the current password of a signed-in user under the sign-in limits."""
        auth_key = _b64_exact(data.get("auth_key"), 32)
        if auth_key is None:
            return error("invalid", 400)
        row = conn.execute(
            "SELECT username, auth_hash FROM accounts WHERE id = ?", (account,)
        ).fetchone()
        if row is None:
            return error("unauthorized", 401)
        name = str(row["username"])
        address = limits.client_address(
            request.remote_addr,
            request.headers.get("X-Forwarded-For"),
            settings.proxy_hops,
            settings.proxy_networks,
        )
        wait = limiter.retry_after(name, address)
        if wait is not None:
            return too_many(wait)
        checked = verify(row["auth_hash"], base64.b64encode(auth_key).decode())
        if checked is None:
            resp, status = error("busy", 503)
            resp.headers["Retry-After"] = "10"
            return resp, status
        wait = limiter.retry_after(name, address)
        if wait is not None:
            return too_many(wait)
        if not checked:
            limiter.fail(name, address)
            limits.event("password check failed for username", name)
            return error("wrong_password", 403)
        return None

    @app.get("/api/account")
    def own_account() -> tuple[Response, int] | Response:
        account, refused = vault_owner(allow_admin=True)
        if refused or account is None:
            return refused or error("unauthorized", 401)
        row = conn.execute(
            "SELECT username, salt, kdf, wrapped_key, logins FROM accounts WHERE id = ?",
            (account,),
        ).fetchone()
        return jsonify(
            {
                "username": row["username"],
                "salt": row["salt"],
                "kdf": _stored_kdf(row["kdf"]),
                "wrapped_key": row["wrapped_key"],
                "logins": _stored_logins(row["logins"]),
            }
        )

    def replace_password(convert: bool) -> tuple[Response, int] | Response:
        """Stores a new password, its settings and the ways to sign in made for it.

        A conversion does the same for an account of an earlier version, once,
        and leaves the other sign-ins open. An administrator has no vault, so
        their change carries no ways to sign in.
        """
        account, refused = vault_owner(allow_admin=not convert)
        if refused or account is None:
            return refused or error("unauthorized", 401)
        is_admin = current_role(account) == "admin"
        data = body()
        new_key = _b64_exact(data.get("new_auth_key"), 32) if data else None
        new_salt = _b64_exact(data.get("new_salt"), 16) if data else None
        kdf = _valid_kdf(data.get("new_kdf")) if data else None
        logins = _valid_logins(data.get("logins")) if data and not is_admin else None
        if data is None or new_key is None or new_salt is None or kdf is None:
            return error("invalid", 400)
        if is_admin == (logins is not None) or (is_admin and data.get("logins") is not None):
            return error("invalid", 400)
        refused = prove_password(account, data)
        if refused:
            return refused
        stored = conn.execute("SELECT logins FROM accounts WHERE id = ?", (account,)).fetchone()
        if stored is None:
            return error("unauthorized", 401)
        if convert:
            if stored["logins"] is not None:
                return error("invalid", 400)
        # Ways to sign in made again never equal the stored ones, so these were not made for the new password.
        elif (
            not is_admin and stored["logins"] is not None and json.loads(stored["logins"]) == logins
        ):
            return error("invalid", 400)
        auth_hash = hasher.hash(base64.b64encode(new_key).decode())
        current = _hash(request.cookies.get(COOKIE, ""))
        conn.execute("BEGIN IMMEDIATE")
        conn.execute(
            "UPDATE accounts SET salt = ?, auth_hash = ?, wrapped_key = '', kdf = ?, logins = ?"
            " WHERE id = ?",
            (
                data["new_salt"],
                auth_hash,
                json.dumps(kdf),
                None if logins is None else json.dumps(logins),
                account,
            ),
        )
        if not convert:
            conn.execute(
                "DELETE FROM sessions WHERE account_id = ? AND token_hash != ?", (account, current)
            )
        # The current sign-in goes on with a new token, keeping its expiry and what it has seen.
        token = secrets.token_urlsafe(32)
        conn.execute(
            "UPDATE sessions SET token_hash = ? WHERE token_hash = ?", (_hash(token), current)
        )
        conn.execute("COMMIT")
        owner = conn.execute("SELECT username FROM accounts WHERE id = ?", (account,)).fetchone()
        limits.event(
            "password converted for username" if convert else "password changed for username",
            owner["username"] if owner else account,
        )
        resp = jsonify({})
        resp.set_cookie(
            COOKIE,
            token,
            max_age=SESSION_LIFETIME,
            httponly=True,
            secure=True,
            samesite="Lax",
            path="/",
        )
        return resp

    @app.post("/api/account/password")
    def change_password() -> tuple[Response, int] | Response:
        return replace_password(convert=False)

    @app.post("/api/account/convert")
    def convert_account() -> tuple[Response, int] | Response:
        return replace_password(convert=True)

    @app.delete("/api/account")
    def delete_account() -> tuple[Response, int] | Response:
        account, refused = vault_owner()
        if refused or account is None:
            return refused or error("unauthorized", 401)
        refused = prove_password(account, body() or {})
        if refused:
            return refused
        conn.execute("DELETE FROM accounts WHERE id = ?", (account,))
        limits.event("account removed", account)
        resp = jsonify({})
        resp.delete_cookie(COOKIE, path="/", secure=True, httponly=True, samesite="Lax")
        return resp

    def sign_in_id(token_hash: str) -> str:
        """What the list shows of a sign-in: nothing that could be presented as a cookie."""
        return hashlib.sha256(b"sign-in:" + token_hash.encode()).hexdigest()[:24]

    def owner_name(account: str) -> str:
        row = conn.execute("SELECT username FROM accounts WHERE id = ?", (account,)).fetchone()
        return str(row["username"]) if row else account

    @app.get("/api/sessions")
    def list_sessions() -> tuple[Response, int] | Response:
        account, refused = vault_owner()
        if refused or account is None:
            return refused or error("unauthorized", 401)
        now = int(time.time())
        current = _hash(request.cookies.get(COOKIE, ""))
        rows = conn.execute(
            "SELECT token_hash, expires_at FROM sessions WHERE account_id = ? AND expires_at > ?"
            " AND COALESCE(last_seen_at, ?) > ? ORDER BY expires_at, token_hash",
            (account, now, now, now - SESSION_IDLE),
        ).fetchall()
        return jsonify(
            {
                "sessions": [
                    {
                        "id": sign_in_id(r["token_hash"]),
                        "began_at": int(r["expires_at"]) - SESSION_LIFETIME,
                        "current": r["token_hash"] == current,
                    }
                    for r in rows
                ]
            }
        )

    @app.post("/api/sessions/end")
    def end_sessions() -> tuple[Response, int] | Response:
        account, refused = vault_owner()
        if refused or account is None:
            return refused or error("unauthorized", 401)
        data = body() or {}
        target = data.get("id")
        if (data.get("all") is True) != (target is None) or not (
            target is None or isinstance(target, str)
        ):
            return error("invalid", 400)
        refused = prove_password(account, data)
        if refused:
            return refused
        current = _hash(request.cookies.get(COOKIE, ""))
        ended = []
        for row in conn.execute(
            "SELECT token_hash FROM sessions WHERE account_id = ?", (account,)
        ).fetchall():
            if target is None or sign_in_id(row["token_hash"]) == target:
                ended.append(row["token_hash"])
        for token_hash in ended:
            conn.execute("DELETE FROM sessions WHERE token_hash = ?", (token_hash,))
        limits.event("sign-ins ended for username", owner_name(account))
        resp = jsonify({})
        if current in ended:
            resp.delete_cookie(COOKIE, path="/", secure=True, httponly=True, samesite="Lax")
        return resp

    def administrator() -> tuple[Response, int] | None:
        account = current_account()
        if account is None:
            return error("unauthorized", 401)
        if current_role(account) != "admin":
            limits.event("request refused for a missing right", request.method, request.path)
            return error("forbidden", 403)
        return None

    @app.get("/api/invites")
    def list_invites() -> tuple[Response, int] | Response:
        refused = administrator()
        if refused:
            return refused
        return jsonify({"invites": invites.open_invites(conn)})

    @app.post("/api/invites")
    def create_invite() -> tuple[Response, int] | Response:
        refused = administrator()
        if refused:
            return refused
        data = body() or {}
        kind = data.get("kind", "user")
        if kind not in ("user", "admin"):
            return error("invalid", 400)
        token, invite_id = invites.create(conn, kind=kind)
        limits.event("invite created", kind, invite_id)
        return jsonify({"id": invite_id, "token": token})

    @app.get("/api/accounts")
    def list_accounts() -> tuple[Response, int] | Response:
        refused = administrator()
        if refused:
            return refused
        rows = conn.execute("SELECT id, username, role FROM accounts ORDER BY created_at, username")
        return jsonify({"accounts": [dict(r) for r in rows]})

    @app.delete("/api/accounts/<account_id>")
    def remove_account(account_id: str) -> tuple[Response, int] | Response:
        refused = administrator()
        if refused:
            return refused
        conn.execute("BEGIN IMMEDIATE")
        row = conn.execute("SELECT role FROM accounts WHERE id = ?", (account_id,)).fetchone()
        if row is None:
            conn.execute("ROLLBACK")
            return error("not_found", 404)
        if row["role"] == "admin":
            admins = conn.execute("SELECT COUNT(*) FROM accounts WHERE role = 'admin'").fetchone()[
                0
            ]
            if admins <= 1:
                conn.execute("ROLLBACK")
                return error("last_administrator", 409)
        conn.execute("DELETE FROM accounts WHERE id = ?", (account_id,))
        conn.execute("COMMIT")
        limits.event("account removed", account_id)
        return jsonify({})

    @app.delete("/api/accounts/<account_id>/sessions")
    def end_account_sessions(account_id: str) -> tuple[Response, int] | Response:
        refused = administrator()
        if refused:
            return refused
        row = conn.execute("SELECT username FROM accounts WHERE id = ?", (account_id,)).fetchone()
        if row is None:
            return error("not_found", 404)
        conn.execute("DELETE FROM sessions WHERE account_id = ?", (account_id,))
        limits.event("sign-ins ended for username", row["username"])
        return jsonify({})

    @app.delete("/api/invites/<invite_id>")
    def revoke_invite(invite_id: str) -> tuple[Response, int] | Response:
        refused = administrator()
        if refused:
            return refused
        if not invites.revoke(conn, invite_id):
            return error("not_found", 404)
        return jsonify({})

    @app.get("/api/rates")
    def market_rates() -> tuple[Response, int] | Response:
        account, refused = vault_owner()
        if refused or account is None:
            return refused or error("unauthorized", 401)
        date = request.args.get("date", "")
        if set(request.args) != {"date"} or not DATE_PATTERN.fullmatch(date):
            return error("invalid", 400)
        now = time.monotonic()
        cached = rate_cache.get(date)
        if cached and cached[0] > now:
            found: rates.Rates | None = cached[1]
        else:
            if not lookups.acquire(blocking=False):
                resp, status = error("busy", 503)
                resp.headers["Retry-After"] = "10"
                return resp, status
            # The lookup is slow and needs no database, so give the turn back meanwhile.
            turn.release()
            try:
                try:
                    found = rates.lookup(date)
                except rates.Unavailable:
                    found = None
            finally:
                turn.acquire()
                lookups.release()
            now = time.monotonic()
            for key in [k for k, (until, _) in rate_cache.items() if until <= now]:
                del rate_cache[key]
            while len(rate_cache) >= RATE_CACHE_SIZE:
                del rate_cache[next(iter(rate_cache))]
            rate_cache[date] = (now + (RATE_TTL if found is not None else RATE_FAILED_TTL), found)
        if found is None:
            return error("unavailable", 502)
        return jsonify({"rates": found})

    @app.get("/api/records")
    def list_records() -> tuple[Response, int] | Response:
        account, refused = vault_owner()
        if refused or account is None:
            return refused or error("unauthorized", 401)
        see_restores(account)
        rows = conn.execute(
            "SELECT id, type, version, schema_version, data FROM records WHERE account_id = ?",
            (account,),
        ).fetchall()
        return jsonify({"records": [dict(r) for r in rows], "manifest": read_manifest(account)})

    def read_manifest(account: str) -> Json | None:
        row = conn.execute(
            "SELECT manifest, manifest_seq FROM accounts WHERE id = ?", (account,)
        ).fetchone()
        if row is None or row["manifest"] is None:
            return None
        return {"data": row["manifest"], "seq": row["manifest_seq"]}

    @app.get("/api/manifest")
    def get_manifest() -> tuple[Response, int] | Response:
        account, refused = vault_owner()
        if refused or account is None:
            return refused or error("unauthorized", 401)
        return jsonify({"manifest": read_manifest(account)})

    @app.put("/api/manifest")
    def seed_manifest() -> tuple[Response, int] | Response:
        """Gives a vault that has no list its first one."""
        account, refused = vault_owner()
        if refused or account is None:
            return refused or error("unauthorized", 401)
        manifest = valid_manifest((body() or {}).get("manifest"))
        if manifest is None:
            return error("invalid", 400)
        conn.execute("BEGIN IMMEDIATE")
        if outdated(account):
            conn.execute("ROLLBACK")
            return error("stale", 409)
        held = conn.execute("SELECT manifest FROM accounts WHERE id = ?", (account,)).fetchone()
        if held is None or held["manifest"] is not None or not store_manifest(account, manifest):
            conn.execute("ROLLBACK")
            return error("manifest_conflict", 409)
        conn.execute("COMMIT")
        return jsonify({})

    @app.put("/api/records")
    def replace_records() -> tuple[Response, int] | Response:
        """Replaces every record of the account at once, or none."""
        account, refused = vault_owner()
        if refused or account is None:
            return refused or error("unauthorized", 401)
        data = body()
        records = data.get("records") if data else None
        if not isinstance(records, list) or len(records) > MAX_RECORDS:
            return error("invalid", 400)
        checked = [valid_record(r) for r in records]
        if any(r is None for r in checked):
            return error("invalid", 400)
        good: list[Json] = [r for r in checked if r is not None]
        manifest = data.get("manifest") if data else None
        if manifest is not None:
            manifest = valid_manifest(manifest, base=False)
            if manifest is None:
                return error("invalid", 400)
        ids = {r["id"] for r in good}
        if len(ids) != len(good) or not any(r["type"] == "settings" for r in good):
            return error("invalid", 400)
        if sum(len(r["data"].encode()) for r in good) > MAX_ACCOUNT_BYTES:
            return error("too_large", 413)
        conn.execute("BEGIN IMMEDIATE")
        if outdated(account):
            conn.execute("ROLLBACK")
            return error("stale", 409)
        try:
            conn.execute("UPDATE accounts SET restores = restores + 1 WHERE id = ?", (account,))
            conn.execute(
                "UPDATE accounts SET manifest = ?, manifest_seq = manifest_seq + 1 WHERE id = ?",
                (manifest["data"] if manifest else None, account),
            )
            see_restores(account)
            conn.execute("DELETE FROM records WHERE account_id = ?", (account,))
            conn.executemany(
                "INSERT INTO records (account_id, id, type, version, schema_version, data) "
                "VALUES (?, ?, ?, ?, ?, ?)",
                [
                    (account, r["id"], r["type"], r["version"], r["schema_version"], r["data"])
                    for r in good
                ],
            )
            conn.execute("COMMIT")
        except sqlite3.Error:
            conn.execute("ROLLBACK")
            return error("invalid", 400)
        return jsonify({})

    @app.put("/api/records/<record_id>")
    def put_record(record_id: str) -> tuple[Response, int] | Response:
        account, refused = vault_owner()
        if refused or account is None:
            return refused or error("unauthorized", 401)
        data = body()
        rec = valid_record(data)
        if rec is None or rec["id"] != record_id:
            return error("invalid", 400)
        manifest = None
        if data and data.get("manifest") is not None:
            manifest = valid_manifest(data["manifest"])
            if manifest is None:
                return error("invalid", 400)
        conn.execute("BEGIN IMMEDIATE")
        if outdated(account):
            conn.execute("ROLLBACK")
            return error("stale", 409)
        existing = conn.execute(
            "SELECT version, LENGTH(CAST(data AS BLOB)) AS size FROM records "
            "WHERE account_id = ? AND id = ?",
            (account, record_id),
        ).fetchone()
        if existing is not None and rec["version"] <= existing["version"]:
            conn.execute("ROLLBACK")
            return error("stale", 409)
        count, size = conn.execute(
            "SELECT COUNT(*), COALESCE(SUM(LENGTH(CAST(data AS BLOB))), 0) FROM records WHERE account_id = ?",
            (account,),
        ).fetchone()
        new_size = len(rec["data"].encode())
        old_size = existing["size"] if existing else 0
        # A change may not grow the account beyond its size. Shrinking is always fine.
        too_big = new_size > old_size and size - old_size + new_size > MAX_ACCOUNT_BYTES
        if (existing is None and count >= MAX_RECORDS) or too_big:
            conn.execute("ROLLBACK")
            return error("too_large", 413)
        conn.execute(
            "INSERT OR REPLACE INTO records "
            "(account_id, id, type, version, schema_version, data) VALUES (?, ?, ?, ?, ?, ?)",
            (account, record_id, rec["type"], rec["version"], rec["schema_version"], rec["data"]),
        )
        if manifest is not None and not store_manifest(account, manifest):
            conn.execute("ROLLBACK")
            return error("manifest_conflict", 409)
        conn.execute("COMMIT")
        return jsonify({})

    @app.delete("/api/records/<record_id>")
    def delete_record(record_id: str) -> tuple[Response, int] | Response:
        account, refused = vault_owner()
        if refused or account is None:
            return refused or error("unauthorized", 401)
        if not ID_PATTERN.match(record_id):
            return error("invalid", 400)
        data = body()
        manifest = None
        if data and data.get("manifest") is not None:
            manifest = valid_manifest(data["manifest"])
            if manifest is None:
                return error("invalid", 400)
        conn.execute("BEGIN IMMEDIATE")
        if outdated(account):
            conn.execute("ROLLBACK")
            return error("stale", 409)
        conn.execute("DELETE FROM records WHERE account_id = ? AND id = ?", (account, record_id))
        if manifest is not None and not store_manifest(account, manifest):
            conn.execute("ROLLBACK")
            return error("manifest_conflict", 409)
        conn.execute("COMMIT")
        return jsonify({})

    @app.get("/", defaults={"path": "index.html"})
    @app.get("/<path:path>")
    def serve_static(path: str) -> Response:
        if path.startswith("api/"):
            return Response(status=404)
        return send_from_directory(static, path)

    return app
