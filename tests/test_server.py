"""Server tests: static routes, path safety and the compile/run API.

Run from the repo root:  python3 -m unittest discover tests
"""

import http.client
import json
import threading
import unittest

from server import runner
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

    def run_code(self, code, stdin=""):
        res, data = self.request("POST", "/api/run", json.dumps({"code": code, "stdin": stdin}),
                                 {"Content-Type": "application/json"})
        self.assertEqual(res.status, 200)
        return json.loads(data)

    # --- static files -------------------------------------------------------
    def test_pages(self):
        for path in ("/", "/lessons/01-variables.html", "/playground/", "/assets/js/lesson.js", "/assets/css/course.css"):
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

    def test_rejects_foreign_host_and_origin(self):
        res, _ = self.request("GET", "/", headers={"Host": "evil.example"})
        self.assertEqual(res.status, 403)
        res, _ = self.request("POST", "/api/run", "{}", {"Content-Type": "application/json", "Origin": "http://evil.example"})
        self.assertEqual(res.status, 403)

    def test_info(self):
        res, data = self.request("GET", "/api/info")
        self.assertEqual(res.status, 200)
        self.assertIn("version", json.loads(data))

    # --- compile & run ------------------------------------------------------
    @unittest.skipIf(runner.COMPILER is None, "no C++ compiler installed")
    def test_run_with_stdin(self):
        r = self.run_code('#include <iostream>\nint main(){int a,b; std::cin>>a>>b; std::cout<<a+b;}', "3 4")
        self.assertEqual((r["stage"], r["stdout"], r["exit_code"]), ("run", "7", 0))

    @unittest.skipIf(runner.COMPILER is None, "no C++ compiler installed")
    def test_compile_error_mentions_main_cpp(self):
        r = self.run_code("int main() { int x = 1 }")
        self.assertEqual(r["stage"], "compile")
        self.assertRegex(r["compile_output"], r"main\.cpp:1:\d+: error")

    @unittest.skipIf(runner.COMPILER is None, "no C++ compiler installed")
    def test_infinite_loop_times_out(self):
        r = self.run_code("int main() { while (true) {} }")
        self.assertTrue(r["timeout"])


if __name__ == "__main__":
    unittest.main()
