"""Lesson content tests: every exercise answer shown to students must be correct.

For each web/lessons/*.html:
  - "write code" exercises: the starter compiles and does NOT already pass; the solution passes every test.
  - "read the code" exercises: the expected output equals what the program really prints.
  - data-activity and data-id values are unique (they key the students' saved progress).

Run from the repo root:  python3 -m unittest discover tests
"""

import html
import json
import re
import unittest
from pathlib import Path

from server import runner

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


@unittest.skipIf(runner.COMPILER is None, "no C++ compiler installed")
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
        r = runner.compile_and_run(program, html.unescape(stdin.group(1)) if stdin else "")
        self.assertEqual(r["stage"], "run", r["compile_output"])
        self.assertEqual(norm(r["stdout"]), norm(expected))
        self.assertIn('class="explain"', block, "every read-the-code exercise needs an explanation")

    def check_code(self, block):
        tests = json.loads(re.search(r'class="ex-tests">(.*?)</script>', block, re.S).group(1))
        scripts = cpp_scripts(block)
        self.assertEqual(len(scripts), 2, "expected a starter and a .solution")
        starter, solution = scripts
        self.assertIn('class="solution"', block)
        for t in tests:
            r = runner.compile_and_run(solution, t.get("stdin", ""))
            self.assertEqual(r["stage"], "run", r["compile_output"])
            self.assertEqual(norm(r["stdout"]), norm(t["out"]), f"solution fails for input {t.get('stdin')!r}")
        first = runner.compile_and_run(starter, tests[0].get("stdin", ""))
        if first["stage"] == "run":  # bug-hunt starters are allowed not to compile
            self.assertNotEqual(norm(first["stdout"]), norm(tests[0]["out"]), "the starter already passes")


if __name__ == "__main__":
    unittest.main()
