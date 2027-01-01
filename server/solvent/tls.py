"""Serving HTTPS itself: an own certificate, or one from Let's Encrypt (ACME, HTTP-01)."""

import datetime
import http.server
import os
import ssl
import sys
import threading
import time
from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path
from typing import Any, ClassVar

import josepy as jose
from acme import challenges, client, crypto_util, messages
from cheroot.server import HTTPRequest, HTTPServer
from cheroot.ssl.builtin import BuiltinSSLAdapter
from cheroot.wsgi import Server
from cryptography import x509
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ec

from .app import BODY_ALL_RECORDS, SAFE_HEADERS
from .limits import log

LETS_ENCRYPT = "https://acme-v02.api.letsencrypt.org/directory"
RENEW_BEFORE = datetime.timedelta(days=30)
RETRY_SECONDS = 600


@dataclass
class Settings:
    cert: str
    key: str
    domain: str
    directory: str
    acme_port: int
    interval: float

    @property
    def enabled(self) -> bool:
        return bool(self.cert or self.domain)


def read_settings() -> Settings:
    """Reads the HTTPS settings. Exits when both ways are chosen or one is half given."""
    env = os.environ
    s = Settings(
        cert=env.get("SOLVENT_TLS_CERT", ""),
        key=env.get("SOLVENT_TLS_KEY", ""),
        domain=env.get("SOLVENT_ACME_DOMAIN", ""),
        directory=env.get("SOLVENT_ACME_DIRECTORY", LETS_ENCRYPT),
        acme_port=int(env.get("SOLVENT_ACME_PORT", "80")),
        interval=float(env.get("SOLVENT_TLS_CHECK_SECONDS", "3600")),
    )
    if (s.cert or s.key) and s.domain:
        sys.exit(
            "Choose only one way to serve HTTPS: either SOLVENT_TLS_CERT with SOLVENT_TLS_KEY, "
            "or SOLVENT_ACME_DOMAIN for Let's Encrypt."
        )
    if bool(s.cert) != bool(s.key):
        sys.exit("SOLVENT_TLS_CERT and SOLVENT_TLS_KEY must be set together.")
    return s


def load_context(cert: str, key: str) -> ssl.SSLContext:
    """A server context for the files, or an error whose text says why they cannot be used."""
    try:
        context: ssl.SSLContext = BuiltinSSLAdapter(cert, key).context
        return context
    except (ssl.SSLError, OSError, ValueError) as exc:
        raise ValueError(
            f"the certificate {cert} or its key {key} cannot be read or do not match: {exc}"
        ) from exc


class SafeRequest(HTTPRequest):
    """Answers the server writes itself, such as 400 or 431, carry the safety headers."""

    def simple_response(self, status: Any, msg: Any = "") -> None:
        status = str(status)
        if isinstance(msg, str):
            msg = msg.encode("ISO-8859-1")
        lines = [
            f"{self.server.protocol} {status}",
            f"Content-Length: {len(msg)}",
            "Content-Type: text/plain",
        ]
        lines += [f"{k}: {v}" for k, v in SAFE_HEADERS.items()]
        if status[:3] in {"413", "414"}:
            self.close_connection = True
            lines.append("Connection: close")
        data = ("\r\n".join(lines) + "\r\n\r\n").encode("ISO-8859-1") + msg
        try:
            self.conn.wfile.write(data)
        except OSError:
            pass


class _Connection(HTTPServer.ConnectionClass):  # type: ignore[misc]
    RequestHandlerClass = SafeRequest


def _mtimes(*paths: str) -> tuple[float, ...]:
    return tuple(os.stat(p).st_mtime_ns for p in paths)


def _every(seconds: float, step: Callable[[], None]) -> None:
    def loop() -> None:
        while True:
            time.sleep(seconds)
            step()

    threading.Thread(target=loop, daemon=True).start()


def make_adapter(cert: str, key: str, settings: Settings, data_dir: Path) -> BuiltinSSLAdapter:
    try:
        return BuiltinSSLAdapter(cert, key)
    except (ssl.SSLError, OSError, ValueError) as exc:
        if not settings.domain:
            sys.exit(
                f"the certificate {cert} or its key {key} cannot be read or do not match: {exc}"
            )
    # With no certificate yet, start on a throwaway one, so the server can go on and retry.
    return _placeholder(data_dir)


def serve(app: Any, host: str, port: int, settings: Settings, data_dir: Path) -> None:
    if settings.domain:
        cert, key = obtain_first(settings, data_dir)
    else:
        cert, key = settings.cert, settings.key
    adapter = make_adapter(cert, key, settings, data_dir)
    server = Server((host, port), app, numthreads=4, server_name="solvent")
    server.ConnectionClass = _Connection
    server.max_request_body_size = BODY_ALL_RECORDS
    server.max_request_header_size = 64 * 1024
    server.ssl_adapter = adapter
    seen = {"stamp": _safe_mtimes(cert, key)}

    def reload() -> None:
        stamp = _safe_mtimes(cert, key)
        if stamp == seen["stamp"]:
            return
        seen["stamp"] = stamp
        try:
            adapter.context = load_context(cert, key)
            log.info("https: took over the renewed certificate %s", cert)
        except ValueError as exc:
            log.error("https: keeping the earlier certificate, the new one was not used: %s", exc)

    _every(settings.interval, reload)
    if settings.domain:
        _every(settings.interval, lambda: renew_if_due(settings, data_dir))
    try:
        server.start()
    except KeyboardInterrupt:
        server.stop()


def _safe_mtimes(*paths: str) -> tuple[float, ...]:
    try:
        return _mtimes(*paths)
    except OSError:
        return ()


def _placeholder(data_dir: Path) -> BuiltinSSLAdapter:
    key = ec.generate_private_key(ec.SECP384R1())
    cert = crypto_util.make_self_signed_cert(key, ["localhost"])
    folder = data_dir / "tls"
    folder.mkdir(parents=True, exist_ok=True)
    p = folder / "placeholder.pem"
    p.write_bytes(
        key.private_bytes(
            serialization.Encoding.PEM,
            serialization.PrivateFormat.PKCS8,
            serialization.NoEncryption(),
        )
        + cert.public_bytes(serialization.Encoding.PEM)
    )
    p.chmod(0o600)
    try:
        return BuiltinSSLAdapter(str(p), str(p))
    finally:
        p.unlink()


# --- Let's Encrypt ---------------------------------------------------------------------------


def _paths(data_dir: Path) -> tuple[Path, Path, Path]:
    folder = data_dir / "tls"
    folder.mkdir(parents=True, exist_ok=True)
    return folder / "account.key", folder / "cert.pem", folder / "key.pem"


def _expires(cert_path: Path) -> datetime.datetime | None:
    try:
        cert = x509.load_pem_x509_certificate(cert_path.read_bytes())
    except OSError, ValueError:
        return None
    return cert.not_valid_after_utc


def _account_key(path: Path) -> jose.jwk.JWKRSA:
    from cryptography.hazmat.primitives.asymmetric import rsa

    if path.exists():
        priv: Any = serialization.load_pem_private_key(path.read_bytes(), None)
    else:
        priv = rsa.generate_private_key(65537, 3072)
        path.write_bytes(
            priv.private_bytes(
                serialization.Encoding.PEM,
                serialization.PrivateFormat.PKCS8,
                serialization.NoEncryption(),
            )
        )
        path.chmod(0o600)
    return jose.jwk.JWKRSA(key=priv)


class _Challenges(http.server.BaseHTTPRequestHandler):
    answers: ClassVar[dict[str, str]] = {}

    def do_GET(self) -> None:
        prefix = "/.well-known/acme-challenge/"
        body = self.answers.get(self.path[len(prefix) :]) if self.path.startswith(prefix) else None
        self.send_response(200 if body else 404)
        self.send_header("Content-Type", "text/plain")
        data = (body or "").encode()
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, format: str, *args: Any) -> None:
        pass


def fetch(settings: Settings, data_dir: Path) -> None:
    """Gets a certificate for the domain and stores it. Raises with the reason on failure."""
    account_path, cert_path, key_path = _paths(data_dir)
    account = _account_key(account_path)
    net = client.ClientNetwork(account, user_agent="solvent")
    directory = client.ClientV2.get_directory(settings.directory, net)
    acme = client.ClientV2(directory, net)
    try:
        acme.new_account(messages.NewRegistration.from_data(terms_of_service_agreed=True))
    except Exception as exc:
        if type(exc).__name__ != "ConflictError":
            raise
        net.account = acme.query_registration(
            messages.RegistrationResource(uri=str(exc), body=messages.Registration())
        )
    key = ec.generate_private_key(ec.SECP384R1())
    key_pem = key.private_bytes(
        serialization.Encoding.PEM,
        serialization.PrivateFormat.PKCS8,
        serialization.NoEncryption(),
    )
    order = acme.new_order(crypto_util.make_csr(key_pem, [settings.domain]))
    answers: dict[str, str] = {}
    for authz in order.authorizations:
        for chall in authz.body.challenges:
            if isinstance(chall.chall, challenges.HTTP01):
                token = chall.chall.encode("token")
                answers[token] = chall.chall.validation(account)
    if not answers:
        raise RuntimeError("Let's Encrypt offered no HTTP-01 challenge")
    handler = type("Handler", (_Challenges,), {"answers": answers})
    httpd = http.server.ThreadingHTTPServer(("", settings.acme_port), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    try:
        for authz in order.authorizations:
            for chall in authz.body.challenges:
                if isinstance(chall.chall, challenges.HTTP01):
                    acme.answer_challenge(chall, chall.response(account))
        deadline = datetime.datetime.now() + datetime.timedelta(seconds=90)
        order = acme.poll_and_finalize(order, deadline)
    finally:
        httpd.shutdown()
        httpd.server_close()
    # Write the key first: the certificate file is what a reload watches.
    key_path.write_bytes(key_pem)
    key_path.chmod(0o600)
    tmp = cert_path.with_suffix(".new")
    tmp.write_text(order.fullchain_pem)
    tmp.replace(cert_path)


def _try_fetch(settings: Settings, data_dir: Path) -> bool:
    log.info("https: asking Let's Encrypt for a certificate for %s", settings.domain)
    try:
        fetch(settings, data_dir)
    except Exception as exc:  # noqa: BLE001
        log.error(
            "https: no certificate for %s from Let's Encrypt (%s): %s",
            settings.domain,
            type(exc).__name__,
            exc,
        )
        return False
    log.info("https: got a certificate for %s", settings.domain)
    return True


def obtain_first(settings: Settings, data_dir: Path) -> tuple[str, str]:
    _, cert_path, key_path = _paths(data_dir)
    exp = _expires(cert_path)
    now = datetime.datetime.now(datetime.UTC)
    if exp is None or exp <= now:
        _try_fetch(settings, data_dir)
    return str(cert_path), str(key_path)


_last_try = [0.0]


def renew_if_due(settings: Settings, data_dir: Path) -> None:
    _, cert_path, _ = _paths(data_dir)
    exp = _expires(cert_path)
    now = datetime.datetime.now(datetime.UTC)
    if exp is not None and exp - now > RENEW_BEFORE:
        return
    if time.monotonic() - _last_try[0] < min(RETRY_SECONDS, settings.interval):
        return
    _last_try[0] = time.monotonic()
    _try_fetch(settings, data_dir)
