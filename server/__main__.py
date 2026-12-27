"""Entry point: python3 -m server [--port 8000] [--no-browser]"""

import argparse
import webbrowser

from . import vendor
from .app import make_server


def main():
    ap = argparse.ArgumentParser(prog="python3 -m server", description="Local C++ course server")
    ap.add_argument("--port", type=int, default=8000)
    ap.add_argument("--no-browser", action="store_true", help="Do not open the browser")
    args = ap.parse_args()

    try:
        vendor.ensure()   # the in-browser C++ compiler: downloaded once into web/vendor/
    except OSError as e:
        print(f"WARNING: could not download the in-browser C++ compiler ({e}). Code cells won't run.")

    server = make_server(args.port)
    url = f"http://localhost:{args.port}"
    print(f"Course:      {url}/")
    print(f"Playground:  {url}/playground/   (Ctrl+C to stop)")
    if not args.no_browser:
        webbrowser.open(url + "/")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped.")


if __name__ == "__main__":
    main()
