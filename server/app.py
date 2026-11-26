"""HTTP layer: serves the web/ folder as static files and exposes a small JSON API.

Routes
    GET  /api/info   -> {"compiler", "version"}
    POST /api/run    -> {code, stdin, std, opt} -> result of runner.compile_and_run
    GET  /<path>     -> file under web/ ("/" and folders map to index.html)
"""

import json
import sys
import urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from . import runner

WEB_ROOT = (Path(__file__).resolve().parent.parent / "web").resolve()

CONTENT_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".webp": "image/webp",
    ".ico": "image/x-icon",
}


def resolve_static(url_path: str):
    """Maps a URL path to a file inside WEB_ROOT, or None (missing, hidden, or outside web/)."""
    rel = url_path.lstrip("/")
    target = (WEB_ROOT / rel).resolve()
    if not target.is_relative_to(WEB_ROOT):
        return None
    if target.is_dir():
        target = target / "index.html"
    if any(part.startswith((".", "_")) for part in target.relative_to(WEB_ROOT).parts):
        return None
    if not target.is_file() or target.suffix.lower() not in CONTENT_TYPES:
        return None
    return target


class Handler(BaseHTTPRequestHandler):
    allowed_hosts: set = set()
    quiet = False

    def log_message(self, fmt, *args):
        if not self.quiet:
            sys.stderr.write("[%s] %s\n" % (self.log_date_time_string(), fmt % args))

    # Protection: only accept requests addressed to this server, so another web page
    # open in the same browser cannot use it to run code (DNS rebinding / CSRF).
    def _host_ok(self) -> bool:
        return self.headers.get("Host", "") in self.allowed_hosts

    def _origin_ok(self) -> bool:
        origin = self.headers.get("Origin")
        return origin is None or origin in {f"http://{h}" for h in self.allowed_hosts}

    def _send(self, status: int, body: bytes, ctype: str, extra=None):
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def _json(self, status: int, obj: dict):
        self._send(status, json.dumps(obj).encode("utf-8"), "application/json; charset=utf-8")

    def do_GET(self):
        if not self._host_ok():
            return self._send(403, b"Forbidden", "text/plain")
        path = urllib.parse.unquote(urllib.parse.urlsplit(self.path).path)
        if path == "/api/info":
            return self._json(200, {"compiler": runner.COMPILER, "version": runner.compiler_version()})
        target = resolve_static(path)
        if target is None:
            return self._send(404, b"Not found", "text/plain")
        # Folders need a trailing slash so relative links inside them resolve correctly.
        if (WEB_ROOT / path.lstrip("/")).is_dir() and not path.endswith("/"):
            return self._send(301, b"", "text/plain", {"Location": path + "/"})
        self._send(200, target.read_bytes(), CONTENT_TYPES[target.suffix.lower()])

    def do_POST(self):
        if not (self._host_ok() and self._origin_ok()):
            return self._json(403, {"error": "Origin not allowed"})
        if self.path != "/api/run":
            return self._json(404, {"error": "Not found"})
        if not self.headers.get("Content-Type", "").startswith("application/json"):
            return self._json(415, {"error": "JSON expected"})
        length = int(self.headers.get("Content-Length", 0))
        if length > runner.MAX_CODE * 2:
            return self._json(413, {"error": "Code too large"})
        try:
            data = json.loads(self.rfile.read(length))
        except json.JSONDecodeError:
            return self._json(400, {"error": "Invalid JSON"})
        self._json(200, runner.compile_and_run(
            str(data.get("code", "")), str(data.get("stdin", "")),
            data.get("std", "c++17"), data.get("opt", "-O0")))


def make_server(port: int, host: str = "127.0.0.1") -> ThreadingHTTPServer:
    Handler.allowed_hosts = {f"127.0.0.1:{port}", f"localhost:{port}"}
    return ThreadingHTTPServer((host, port), Handler)
