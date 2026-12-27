"""Server tests: static routes, path safety, and that the server no longer runs code.

Run from the repo root:  python3 -m unittest discover tests
"""

import http.client
import threading
import unittest

from server import vendor
from server.app import Handler, make_server

PORT = 8799
HOST = f"localhost:{PORT}"


class ServerTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        Handler.quiet = True
        cls.srv = make_server(PORT)
        threading.Thread(target=cls.srv.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.srv.shutdown()
        cls.srv.server_close()

    def request(self, method, path, body=None, headers=None):
        conn = http.client.HTTPConnection("127.0.0.1", PORT, timeout=30)
        hdrs = {"Host": HOST, **(headers or {})}
        conn.request(method, path, body=body, headers=hdrs)
        res = conn.getresponse()
        data = res.read()
        conn.close()
        return res, data

    # --- static files -------------------------------------------------------
    def test_pages(self):
        for path in ("/", "/lessons/00-first-program.html", "/lessons/01-variables.html", "/playground/", "/assets/js/lesson.js", "/assets/css/course.css"):
            with self.subTest(path=path):
                res, _ = self.request("GET", path)
                self.assertEqual(res.status, 200)

    def test_folder_without_slash_redirects(self):
        res, _ = self.request("GET", "/playground")
        self.assertEqual(res.status, 301)
        self.assertEqual(res.getheader("Location"), "/playground/")

    def test_cannot_escape_web_root(self):
        for path in ("/../server/app.py", "/%2e%2e/server/app.py", "/..%2fserver/app.py", "/missing.html"):
            with self.subTest(path=path):
                res, _ = self.request("GET", path)
                self.assertEqual(res.status, 404)

    def test_rejects_foreign_host(self):
        res, _ = self.request("GET", "/", headers={"Host": "evil.example"})
        self.assertEqual(res.status, 403)

    def test_does_not_run_code(self):
        """C++ runs in the browser; the old compile-and-run API must be gone."""
        res, _ = self.request("POST", "/api/run", "{}", {"Content-Type": "application/json"})
        self.assertNotEqual(res.status, 200)
        res, _ = self.request("GET", "/api/info")
        self.assertEqual(res.status, 404)

    @unittest.skipUnless(vendor.is_current(), "in-browser toolchain not downloaded (python3 -m server.vendor)")
    def test_compiler_files_are_served_and_cached(self):
        res, _ = self.request("GET", "/vendor/clang/llvm.core4.wasm")
        self.assertEqual((res.status, res.getheader("Content-Type")), (200, "application/wasm"))
        res, _ = self.request("GET", "/vendor/clang/llvm.core4.wasm", headers={"If-Modified-Since": res.getheader("Last-Modified")})
        self.assertEqual(res.status, 304)

if __name__ == "__main__":
    unittest.main()
