#!/usr/bin/env python3
"""
Servidor local para compilar y ejecutar C++ desde el navegador.

Uso:
    python3 server.py            # http://127.0.0.1:8000
    python3 server.py --port 9000

Solo usa la biblioteca estándar de Python y el compilador instalado
(g++ o clang++). No se conecta a ningún servicio externo.
"""

import argparse
import json
import os
import shutil
import subprocess
import sys
import tempfile
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
INDEX = ROOT / "index.html"

COMPILE_TIMEOUT = 20      # segundos
RUN_TIMEOUT = 5           # segundos
MAX_OUTPUT = 64 * 1024    # bytes de salida que se devuelven
MAX_CODE = 200 * 1024     # tamaño máximo del código fuente
STANDARDS = {"c++11", "c++14", "c++17", "c++20", "c++23"}


def find_compiler():
    for name in ("g++", "clang++"):
        path = shutil.which(name)
        if path:
            return path
    return None


COMPILER = find_compiler()


def truncate(data: bytes) -> str:
    text = data.decode("utf-8", errors="replace")
    if len(data) > MAX_OUTPUT:
        text = text[:MAX_OUTPUT] + "\n... [salida truncada]"
    return text


def compile_and_run(code: str, stdin: str, std: str, opt: str) -> dict:
    if COMPILER is None:
        return {"stage": "compile", "ok": False,
                "compile_output": "No se encontró g++ ni clang++ en el PATH."}

    with tempfile.TemporaryDirectory(prefix="cppweb_") as tmp:
        src = Path(tmp) / "main.cpp"
        exe = Path(tmp) / ("main.exe" if os.name == "nt" else "main")
        src.write_text(code, encoding="utf-8")

        cmd = [COMPILER, f"-std={std}", opt, "-Wall", "-Wextra",
               "-fdiagnostics-color=never", str(src), "-o", str(exe)]
        try:
            comp = subprocess.run(cmd, cwd=tmp, capture_output=True,
                                  timeout=COMPILE_TIMEOUT)
        except subprocess.TimeoutExpired:
            return {"stage": "compile", "ok": False,
                    "compile_output": "La compilación tardó demasiado."}

        compile_output = truncate(comp.stdout + comp.stderr).replace(str(src), "main.cpp")
        if comp.returncode != 0:
            return {"stage": "compile", "ok": False,
                    "compile_output": compile_output}

        try:
            run = subprocess.run([str(exe)], cwd=tmp, input=stdin.encode("utf-8"),
                                 capture_output=True, timeout=RUN_TIMEOUT)
            return {"stage": "run", "ok": run.returncode == 0,
                    "compile_output": compile_output,
                    "stdout": truncate(run.stdout),
                    "stderr": truncate(run.stderr),
                    "exit_code": run.returncode,
                    "timeout": False}
        except subprocess.TimeoutExpired as e:
            return {"stage": "run", "ok": False,
                    "compile_output": compile_output,
                    "stdout": truncate(e.stdout or b""),
                    "stderr": truncate(e.stderr or b""),
                    "exit_code": None,
                    "timeout": True}


class Handler(BaseHTTPRequestHandler):
    allowed_hosts: set = set()

    def log_message(self, fmt, *args):
        sys.stderr.write("[%s] %s\n" % (self.log_date_time_string(), fmt % args))

    # Protección: solo aceptar peticiones dirigidas a este servidor
    # (evita que otra página web abierta en el navegador ejecute código aquí).
    def _host_ok(self) -> bool:
        return self.headers.get("Host", "") in self.allowed_hosts

    def _origin_ok(self) -> bool:
        origin = self.headers.get("Origin")
        if origin is None:
            return True
        return origin in {f"http://{h}" for h in self.allowed_hosts}

    def _send(self, status: int, body: bytes, ctype: str):
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _json(self, status: int, obj: dict):
        self._send(status, json.dumps(obj).encode("utf-8"), "application/json; charset=utf-8")

    def do_GET(self):
        if not self._host_ok():
            return self._send(403, b"Forbidden", "text/plain")
        if self.path in ("/", "/index.html"):
            return self._send(200, INDEX.read_bytes(), "text/html; charset=utf-8")
        if self.path == "/info":
            return self._json(200, {"compiler": COMPILER, "version": compiler_version()})
        self._send(404, b"Not found", "text/plain")

    def do_POST(self):
        if not (self._host_ok() and self._origin_ok()):
            return self._json(403, {"error": "Origen no permitido"})
        if self.path != "/run":
            return self._json(404, {"error": "No encontrado"})
        if not self.headers.get("Content-Type", "").startswith("application/json"):
            return self._json(415, {"error": "Se esperaba JSON"})

        length = int(self.headers.get("Content-Length", 0))
        if length > MAX_CODE * 2:
            return self._json(413, {"error": "Código demasiado grande"})
        try:
            data = json.loads(self.rfile.read(length))
        except json.JSONDecodeError:
            return self._json(400, {"error": "JSON inválido"})

        code = str(data.get("code", ""))
        stdin = str(data.get("stdin", ""))
        std = data.get("std", "c++17")
        opt = data.get("opt", "-O0")
        if std not in STANDARDS:
            std = "c++17"
        if opt not in {"-O0", "-O1", "-O2"}:
            opt = "-O0"

        self._json(200, compile_and_run(code, stdin, std, opt))


_version_cache = None


def compiler_version():
    global _version_cache
    if _version_cache is None:
        if COMPILER is None:
            _version_cache = "no encontrado"
        else:
            out = subprocess.run([COMPILER, "--version"], capture_output=True, text=True)
            _version_cache = (out.stdout or out.stderr).splitlines()[0] if (out.stdout or out.stderr) else COMPILER
    return _version_cache


def main():
    ap = argparse.ArgumentParser(description="Ejecutor local de C++")
    ap.add_argument("--port", type=int, default=8000)
    ap.add_argument("--no-browser", action="store_true", help="No abrir el navegador")
    args = ap.parse_args()

    host = "127.0.0.1"
    Handler.allowed_hosts = {f"127.0.0.1:{args.port}", f"localhost:{args.port}"}

    if COMPILER is None:
        print("ADVERTENCIA: no se encontró g++ ni clang++. Instala un compilador.")
    else:
        print(f"Compilador: {compiler_version()}")

    server = ThreadingHTTPServer((host, args.port), Handler)
    url = f"http://localhost:{args.port}"
    print(f"Abre {url}  (Ctrl+C para detener)")
    if not args.no_browser:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServidor detenido.")


if __name__ == "__main__":
    main()
