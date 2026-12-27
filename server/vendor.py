"""Downloads the in-browser C++ toolchain into web/vendor/ (not checked into git).

    python3 -m server.vendor            # download if missing or outdated
    python3 -m server.vendor --force    # download again

The course compiles and runs C++ entirely in the student's browser:
  - clang/LLVM built for WebAssembly (YoWASP, npm @yowasp/clang): compiles main.cpp to a WASI program;
  - @bjorn3/browser_wasi_shim: runs that program in the page (stdin/stdout/stderr, exit code).
Both are pinned and verified against the npm registry's sha512 integrity. GitHub Actions runs this before
publishing to GitHub Pages; `python3 -m server` runs it automatically the first time.
"""

import base64
import hashlib
import io
import json
import shutil
import sys
import tarfile
import urllib.request
from pathlib import Path

VENDOR = Path(__file__).resolve().parent.parent / "web" / "vendor"

PACKAGES = {
    # folder under web/vendor: (npm package, version, folder inside the package, sha512 integrity)
    "clang": ("@yowasp/clang", "22.0.0-git20695-13", "gen",
              "sha512-nNIUdoQKrttdSEvO7gpkgczB1fhRtiWEqxYNJHloD9EBf0HBu1bvcYnkTYTmUacXDItRGTFWnogWKnfSe+04Cg=="),
    "wasi-shim": ("@bjorn3/browser_wasi_shim", "0.4.2", "dist",
                  "sha512-/iHkCVUG3VbcbmEHn5iIUpIrh7a7WPiwZ3sHy4HZKZzBdSadwdddYDZAII2zBvQYV0Lfi8naZngPCN7WPHI/hA=="),
}
MANIFEST = VENDOR / "versions.json"


def wanted() -> dict:
    return {folder: f"{pkg}@{ver}" for folder, (pkg, ver, _, _) in PACKAGES.items()}


def is_current() -> bool:
    try:
        return json.loads(MANIFEST.read_text()) == wanted() and all((VENDOR / f).is_dir() for f in PACKAGES)
    except (OSError, ValueError):
        return False


def download(folder: str) -> None:
    pkg, version, inner, integrity = PACKAGES[folder]
    url = f"https://registry.npmjs.org/{pkg}/-/{pkg.split('/')[-1]}-{version}.tgz"
    print(f"Downloading {pkg} {version} …", flush=True)
    with urllib.request.urlopen(url, timeout=120) as res:
        data = res.read()
    digest = "sha512-" + base64.b64encode(hashlib.sha512(data).digest()).decode()
    if digest != integrity:
        raise SystemExit(f"Integrity check failed for {url}")
    target = VENDOR / folder
    shutil.rmtree(target, ignore_errors=True)
    prefix = f"package/{inner}/"
    with tarfile.open(fileobj=io.BytesIO(data), mode="r:gz") as tar:
        for member in tar.getmembers():
            name = member.name
            keep = name.startswith(prefix) or name.split("/")[-1].upper().startswith("LICENSE")
            if not member.isfile() or not keep or ".." in name.split("/"):
                continue
            dest = target / (name[len(prefix):] if name.startswith(prefix) else name.split("/")[-1])
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(tar.extractfile(member).read())


def ensure(force: bool = False) -> None:
    """Downloads the pinned toolchain into web/vendor/ unless it is already there."""
    if not force and is_current():
        return
    VENDOR.mkdir(parents=True, exist_ok=True)
    for folder in PACKAGES:
        download(folder)
    MANIFEST.write_text(json.dumps(wanted(), indent=2) + "\n")
    print(f"C++ toolchain ready in {VENDOR}")


if __name__ == "__main__":
    ensure(force="--force" in sys.argv[1:])
