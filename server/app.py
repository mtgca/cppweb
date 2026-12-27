"""HTTP layer: serves the web/ folder as static files, for working on the course locally.

Routes
    GET  /<path>     -> file under web/ ("/" and folders map to index.html)

C++ is compiled and run in the browser (web/assets/js/core/cpp.js), so the server never runs code.
GitHub Pages serves the same files in production.
"""

import sys
import urllib.parse
from email.utils import formatdate, parsedate_to_datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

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
    ".wasm": "application/wasm",
    ".tar": "application/x-tar",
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

    # Only answer requests addressed to this server (protects against DNS rebinding).
    def _host_ok(self) -> bool:
        return self.headers.get("Host", "") in self.allowed_hosts

    def _send(self, status: int, body: bytes, ctype: str, extra=None):
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        if "Cache-Control" not in (extra or {}):
            self.send_header("Cache-Control", "no-store")
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if not self._host_ok():
            return self._send(403, b"Forbidden", "text/plain")
        path = urllib.parse.unquote(urllib.parse.urlsplit(self.path).path)
        target = resolve_static(path)
        if target is None:
            return self._send(404, b"Not found", "text/plain")
        # Folders need a trailing slash so relative links inside them resolve correctly.
        if (WEB_ROOT / path.lstrip("/")).is_dir() and not path.endswith("/"):
            return self._send(301, b"", "text/plain", {"Location": path + "/"})
        ctype = CONTENT_TYPES[target.suffix.lower()]
        if target.is_relative_to(WEB_ROOT / "vendor"):
            return self._send_cached(target, ctype)
        self._send(200, target.read_bytes(), ctype)

    def _send_cached(self, target: Path, ctype: str):
        """The compiler files (~100 MB) are large and rarely change: let the browser keep them, and revalidate."""
        mtime = int(target.stat().st_mtime)
        headers = {"Cache-Control": "no-cache", "Last-Modified": formatdate(mtime, usegmt=True)}
        since = self.headers.get("If-Modified-Since")
        try:
            if since and int(parsedate_to_datetime(since).timestamp()) >= mtime:
                return self._send(304, b"", ctype, headers)
        except (TypeError, ValueError):
            pass
        self._send(200, target.read_bytes(), ctype, headers)


class Server(ThreadingHTTPServer):
    request_queue_size = 128   # a lesson asks for 20+ files at once; the default queue (5) resets some connections


def make_server(port: int, host: str = "127.0.0.1") -> ThreadingHTTPServer:
    Handler.allowed_hosts = {f"127.0.0.1:{port}", f"localhost:{port}"}
    return Server((host, port), Handler)
