"""Compile and run a C++ program with the locally installed compiler (g++ or clang++).

Tests use it for the end-of-lesson IDE practice, which students do in a real IDE with a native compiler.
Everything that runs in the browser is checked with tests/wasm.py instead.
"""

import os
import shutil
import subprocess
import tempfile
from functools import lru_cache
from pathlib import Path

COMPILE_TIMEOUT = 20      # seconds
RUN_TIMEOUT = 5           # seconds
MAX_OUTPUT = 64 * 1024    # bytes of program output returned
MAX_CODE = 200 * 1024     # maximum source size accepted
STANDARDS = {"c++11", "c++14", "c++17", "c++20", "c++23"}
OPT_LEVELS = {"-O0", "-O1", "-O2"}


def find_compiler():
    for name in ("g++", "clang++"):
        path = shutil.which(name)
        if path:
            return path
    return None


COMPILER = find_compiler()


@lru_cache(maxsize=1)
def compiler_version() -> str:
    if COMPILER is None:
        return "not found"
    out = subprocess.run([COMPILER, "--version"], capture_output=True, text=True)
    text = out.stdout or out.stderr
    return text.splitlines()[0] if text else COMPILER


def _truncate(data: bytes) -> str:
    text = data.decode("utf-8", errors="replace")
    if len(data) > MAX_OUTPUT:
        text = text[:MAX_OUTPUT] + "\n... [output truncated]"
    return text


def compile_and_run(code: str, stdin: str = "", std: str = "c++17", opt: str = "-O0") -> dict:
    """Compiles `code` as main.cpp and runs it with `stdin`.

    Returns {"stage": "compile", "ok": False, "compile_output"} when compilation fails, otherwise
    {"stage": "run", "ok", "compile_output", "stdout", "stderr", "exit_code", "timeout"}.
    Compiler messages refer to the file as "main.cpp" (the frontend parses them).
    """
    if std not in STANDARDS:
        std = "c++17"
    if opt not in OPT_LEVELS:
        opt = "-O0"
    if COMPILER is None:
        return {"stage": "compile", "ok": False,
                "compile_output": "Neither g++ nor clang++ was found on the PATH."}

    with tempfile.TemporaryDirectory(prefix="cppweb_") as tmp:
        src = Path(tmp) / "main.cpp"
        exe = Path(tmp) / ("main.exe" if os.name == "nt" else "main")
        src.write_text(code, encoding="utf-8")

        cmd = [COMPILER, f"-std={std}", opt, "-Wall", "-Wextra",
               "-fdiagnostics-color=never", str(src), "-o", str(exe)]
        try:
            comp = subprocess.run(cmd, cwd=tmp, capture_output=True, timeout=COMPILE_TIMEOUT)
        except subprocess.TimeoutExpired:
            return {"stage": "compile", "ok": False, "compile_output": "Compilation took too long."}

        compile_output = _truncate(comp.stdout + comp.stderr).replace(str(src), "main.cpp")
        if comp.returncode != 0:
            return {"stage": "compile", "ok": False, "compile_output": compile_output}

        try:
            run = subprocess.run([str(exe)], cwd=tmp, input=stdin.encode("utf-8"),
                                 capture_output=True, timeout=RUN_TIMEOUT)
            return {"stage": "run", "ok": run.returncode == 0,
                    "compile_output": compile_output,
                    "stdout": _truncate(run.stdout), "stderr": _truncate(run.stderr),
                    "exit_code": run.returncode, "timeout": False}
        except subprocess.TimeoutExpired as e:
            return {"stage": "run", "ok": False,
                    "compile_output": compile_output,
                    "stdout": _truncate(e.stdout or b""), "stderr": _truncate(e.stderr or b""),
                    "exit_code": None, "timeout": True}
