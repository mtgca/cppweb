"""Lesson content tests: every exercise answer shown to students must be correct.

For each web/lessons/*.html:
  - in-browser code is checked with the compiler students really use there, clang for WebAssembly (tests/wasm.py):
  - "write code" exercises: the starter compiles and does NOT already pass; the solution passes every test.
  - "read the code" exercises: the expected output equals what the program really prints.
  - every other code cell compiles (or fails to compile) in the browser just as with a native compiler;
  - "Practice in your IDE" cards, checked with the native compiler students use in their IDE (tests/native.py):
    the backup solution reproduces the example output and every test case;
    reading answers match the code shown and its real output (or it must fail to compile, if so marked).
  - data-activity and data-id values are unique (they key the students' saved progress).

Run from the repo root:  python3 -m unittest discover tests
"""

import html
import json
import re
import unittest
from pathlib import Path

import native
import wasm

LESSONS = sorted((Path(__file__).resolve().parent.parent / "web" / "lessons").glob("*.html"))


def norm(s: str) -> str:
    return "\n".join(line.rstrip() for line in s.replace("\r", "").split("\n")).strip("\n")


def element_end(page: str, start: int) -> int:
    """Index just after the </div> matching the <div> that ends at `start` (script bodies are skipped)."""
    depth, i = 1, start
    token = re.compile(r"<script\b.*?</script>|<div\b|</div>", re.S)
    while depth:
        m = token.search(page, i)
        if m is None:
            raise ValueError("unbalanced <div>")
        if m.group(0) == "<div":
            depth += 1
        elif m.group(0) == "</div>":
            depth -= 1
        i = m.end()
    return i


def exercises(page: str):
    """Yields (activity, kind, opening tag, inner HTML) for each exercise."""
    for m in re.finditer(r'<div class="exercise( predict)?"[^>]*data-activity="([^"]+)"[^>]*>', page):
        yield m.group(2), "predict" if m.group(1) else "code", m.group(0), page[m.end():element_end(page, m.end())]


def cpp_scripts(block: str):
    return re.findall(r'<script type="text/x-c\+\+">\n?(.*?)</script>', block, re.S)


def ide_cards(page: str):
    """Yields (problem id, is_reading, inner HTML) for each end-of-lesson IDE card."""
    for m in re.finditer(r'<div class="ide-ex( reading)?">', page):
        block = page[m.end():element_end(page, m.end())]
        yield re.search(r'class="pid">([^<]+)<', block).group(1), bool(m.group(1)), block


def run_ok(test, program, stdin=""):
    r = native.compile_and_run(program, stdin)
    test.assertEqual(r["stage"], "run", r["compile_output"])
    test.assertFalse(r["timeout"], "timed out")
    test.assertTrue(r["ok"], f"the program ended with exit code {r['exit_code']}")
    return norm(r["stdout"])


def cells(page: str):
    """Yields (data-id, program, stdin, varies) for each runnable code cell, exercises' starters included.
    varies: the cell has data-varies, because its output is meant to differ between compilers (e.g. garbage values)."""
    for m in re.finditer(r'<div class="runnable"[^>]*data-id="([^"]+)"[^>]*>', page):
        stdin = re.search(r'data-stdin="([^"]*)"', m.group(0))
        yield m.group(1), cpp_scripts(page[m.end():element_end(page, m.end())])[0], html.unescape(stdin.group(1)) if stdin else "", "data-varies" in m.group(0)


class LessonContentTest(unittest.TestCase):
    def test_lessons_exist(self):
        self.assertTrue(LESSONS)

    def test_ids_are_unique(self):
        for lesson in LESSONS:
            page = lesson.read_text()
            for attr in ("data-activity", "data-id"):
                values = re.findall(rf'{attr}="([^"]+)"', page)
                dupes = {v for v in values if values.count(v) > 1}
                # a coding exercise reuses its activity id as the cell's data-id; that's one of each
                self.assertFalse(dupes, f"{lesson.name}: duplicate {attr}: {dupes}")

    @unittest.skipUnless(wasm.AVAILABLE, "needs Node and the in-browser toolchain (python3 -m server.vendor)")
    def test_exercises(self):
        for lesson in LESSONS:
            for activity, kind, tag, block in exercises(lesson.read_text()):
                with self.subTest(lesson=lesson.name, exercise=activity):
                    if kind == "predict":
                        self.check_predict(tag, block)
                    else:
                        self.check_code(block)

    def check_predict(self, tag, block):
        (program,) = cpp_scripts(block)
        expected = re.search(r'<script type="text/plain" class="expected">\n?(.*?)</script>', block, re.S).group(1)
        stdin = re.search(r'data-stdin="([^"]*)"', tag)
        r = wasm.compile_and_run(program, html.unescape(stdin.group(1)) if stdin else "")
        self.assertEqual(r["stage"], "run", r["compile_output"])
        self.assertTrue(r["ok"], f"the program ended with exit code {r['exit_code']}")
        self.assertEqual(norm(r["stdout"]), norm(expected))
        self.assertIn('class="explain"', block, "every read-the-code exercise needs an explanation")

    def check_code(self, block):
        tests = json.loads(re.search(r'class="ex-tests">(.*?)</script>', block, re.S).group(1))
        scripts = cpp_scripts(block)
        self.assertEqual(len(scripts), 2, "expected a starter and a .solution")
        starter, solution = scripts
        self.assertIn('class="solution"', block)
        for t in tests:
            r = wasm.compile_and_run(solution, t.get("stdin", ""))
            self.assertEqual(r["stage"], "run", r["compile_output"])
            self.assertTrue(r["ok"], f"the solution ended with exit code {r['exit_code']}")
            self.assertEqual(norm(r["stdout"]), norm(t["out"]), f"solution fails for input {t.get('stdin')!r}")
        def passes(t):  # the same rule as the Check button; bug-hunt starters are allowed not to compile
            r = wasm.compile_and_run(starter, t.get("stdin", ""))
            return r["stage"] == "run" and r["ok"] and norm(r["stdout"]) == norm(t["out"])
        self.assertFalse(all(passes(t) for t in tests), "the starter already passes")

    @unittest.skipUnless(wasm.AVAILABLE and native.COMPILER, "needs the in-browser toolchain and a native compiler")
    def test_cells_behave_like_native(self):
        """A cell that compiles with g++/clang++ compiles in the browser too, and prints the same; one that doesn't, doesn't."""
        for lesson in LESSONS:
            for cell_id, program, stdin, varies in cells(lesson.read_text()):
                with self.subTest(lesson=lesson.name, cell=cell_id):
                    browser, real = wasm.compile_and_run(program, stdin), native.compile_and_run(program, stdin)
                    self.assertEqual(browser["stage"], real["stage"], browser["compile_output"] or real["compile_output"])
                    if real["stage"] == "run" and not real["timeout"] and not varies:
                        self.assertEqual(norm(browser["stdout"]), norm(real["stdout"]))

    @unittest.skipIf(native.COMPILER is None, "no C++ compiler installed")
    def test_ide_practice(self):
        """IDE cards: the backup solution reproduces the example and every test case; reading answers are real."""
        for lesson in LESSONS:
            for pid, reading, block in ide_cards(lesson.read_text()):
                with self.subTest(lesson=lesson.name, problem=pid):
                    self.assertIn('class="ide-help"', block)
                    self.assertGreaterEqual(block.count('class="hint"'), 1, "give at least one hint")
                    self.assertIn('class="explain"', block, "the answer needs an explanation")
                    (program,) = cpp_scripts(block)
                    if reading:
                        self.check_ide_reading(block, program)
                    else:
                        self.check_ide_write(block, program)

    def check_ide_write(self, block, program):
        io = re.search(r'<div class="io">(.*?)</pre></div></div>', block, re.S)
        self.assertIsNotNone(io, "a write card needs an .io block with its expected output")
        io = io.group(1)
        if "Example input" not in io:   # a program that reads nothing has a single correct output
            self.assertNotRegex(re.sub(r"//.*", "", program), r"\b(cin|getline)\b", "this program reads input: give an example input and test cases")
            self.assertNotIn('class="ide-tests"', block)
            out = re.search(r'<div class="io"><div><b>Expected output</b><pre>(.*?)</pre>', block, re.S).group(1)
            self.assertEqual(run_ok(self, program), norm(html.unescape(out)))
            return
        ex = re.search(r'<div class="io"><div><b>Example input</b><pre>(.*?)</pre></div>'
                       r'<div><b>Expected output</b><pre>(.*?)</pre>', block, re.S)
        cases = [{"stdin": html.unescape(ex.group(1)), "out": html.unescape(ex.group(2))}]
        cases += json.loads(re.search(r'class="ide-tests">(.*?)</script>', block, re.S).group(1))
        self.assertGreaterEqual(len(cases), 3, "give at least two test cases besides the example")
        for case in cases:
            self.assertEqual(run_ok(self, program, case["stdin"]), norm(case["out"]),
                             f"solution fails for input {case['stdin']!r}")

    def check_repairs(self, block, program, fixed):
        """The repaired program prints `expected`, and each repair is needed: undoing any one breaks it again."""
        expected = re.search(r'class="expected">\n?(.*?)</script>', block, re.S).group(1)
        self.assertEqual(run_ok(self, fixed), norm(expected))
        bad, good = program.split("\n"), fixed.split("\n")
        self.assertEqual(len(bad), len(good), "repair lines in place")
        for i in (i for i in range(len(good)) if bad[i] != good[i]):
            r = native.compile_and_run("\n".join(good[:i] + [bad[i]] + good[i + 1:]))
            self.assertEqual(r["stage"], "compile", f"line {i + 1} is not an error on its own")

    def check_ide_reading(self, block, program):
        # the answer's program must contain the code shown to the student, line by line
        shown = html.unescape(re.search(r'<pre class="code">\n?(.*?)</pre>', block, re.S).group(1))
        for line in filter(None, (l.strip() for l in shown.split("\n"))):
            self.assertIn(line, program, "the answer's program differs from the code shown")
        if 'data-expect="compile-error"' in block:
            r = native.compile_and_run(program)
            self.assertEqual(r["stage"], "compile", "this program is supposed not to compile")
            self.assertFalse(r["ok"])
            fixed = re.search(r'<script type="text/x-c\+\+" class="fixed">\n?(.*?)</script>', block, re.S)
            if fixed:
                self.check_repairs(block, program, fixed.group(1))
            return
        expected = re.search(r'<script type="text/plain" class="expected">\n?(.*?)</script>', block, re.S).group(1)
        self.assertEqual(run_ok(self, program), norm(expected))


if __name__ == "__main__":
    unittest.main()
