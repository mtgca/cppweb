"""Compile and run C++ exactly as students do in the browser: clang for WebAssembly (web/assets/js/core/cpp.js),
driven through Node by tests/wasm_runner.mjs. Needs Node 22+ and the toolchain in web/vendor/
(python3 -m server.vendor).

AVAILABLE says whether that is possible; set REQUIRE_WASM=1 (as CI does) to make it an error when it isn't.
"""

import atexit
import json
import os
import shutil
import subprocess
from pathlib import Path

from server import vendor

NODE = shutil.which("node")
AVAILABLE = bool(NODE) and vendor.is_current()
REQUIRED = os.environ.get("REQUIRE_WASM") == "1"
if REQUIRED and not AVAILABLE:
    raise RuntimeError("REQUIRE_WASM=1 but Node or the in-browser toolchain (python3 -m server.vendor) is missing")

_proc = None


def compile_and_run(code: str, stdin: str = "", std: str = "c++17") -> dict:
    """Same result shape as the browser's runCode(): {stage, ok, compile_output, stdout, stderr, exit_code, timeout}."""
    global _proc
    if _proc is None:
        script = Path(__file__).with_name("wasm_runner.mjs")
        _proc = subprocess.Popen([NODE, str(script)], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True,
                                 encoding="utf-8")
        atexit.register(_proc.kill)
    _proc.stdin.write(json.dumps({"code": code, "stdin": stdin, "std": std}) + "\n")
    _proc.stdin.flush()
    line = _proc.stdout.readline()
    if not line:
        raise RuntimeError("tests/wasm_runner.mjs stopped unexpectedly")
    return json.loads(line)
