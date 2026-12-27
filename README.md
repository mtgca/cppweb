# C++ from Scratch

An interactive C++ course for first-year students with no programming experience, plus a free-form
playground. Students edit and run real C++ **entirely in their browser**: clang, compiled to WebAssembly,
compiles each program in the page and runs it there. The site is static, so it is hosted on GitHub Pages:
no server, nothing to install, and no third-party services.

It is **not a replacement for an IDE**. The course shows concepts interactively, with tiny programs that
illustrate one idea at a time, so that students can then build bigger programs and harder exercises in a
real IDE. Each lesson ends with exactly that: problems to solve in the IDE.

## Use it

**https://mtgca.github.io/cppweb/** — nothing to install. The first visit downloads the C++ compiler
(about 27 MB); after that the browser keeps it.

## Run it locally

```bash
python3 -m server
```

This opens the course at http://localhost:8000/ (the playground is at http://localhost:8000/playground/).
The first time it downloads the in-browser compiler into `web/vendor/`; after that it works offline.
Options: `--port 9000`, `--no-browser`. Requirements: Python 3.9+ (no extra packages).

## What's inside

| Path | Contents |
|---|---|
| `server/` | Local development server (serves `web/`) and the download of the in-browser compiler |
| `web/index.html` | Course home and syllabus |
| `web/lessons/` | One HTML file per lesson |
| `web/playground/` | Free-form editor with stdin, examples and file open/download |
| `web/assets/` | Shared CSS and JavaScript modules (editor, step-by-step visualizer, quizzes, …) |
| `course/` | Official syllabus and topic coverage (planning; not served to students) |
| `tests/` | Server tests and a headless-browser smoke test |

### Course syllabus

- **Think and compute:** 0. Your first program · 1. Variables and data types · 2. Operators and expressions ·
  3. Text, input and output
- **Control the flow:** 4. Decisions · 5. Repeating with `while` · 6. Repeating with `for`
- **Organize programs:** 7. Functions · 8. Lists with `vector` · 9. Pass by reference · 10. Classes and objects ·
  11. Sorting and tables
- **Under the hood:** 12. Classic arrays · 13. Introduction to pointers · 14. Introduction to dynamic memory

Mostly structured programming, with short introductions to classes and dynamic memory that a second course
develops further. Lessons 0 and 1 are available. See [course/coverage.md](course/coverage.md) for the full topic map.

### Learning features

- Runnable, editable code cells; compiler errors explained in plain language with the line highlighted
- Step-by-step execution showing variables as boxes and the bytes they use in memory
- Exercises throughout every lesson, all with answers that students reveal after trying:
  - **Write code**: tiny programs checked automatically against several inputs; the solution can be copied
    and pasted into the cell
  - **Read the code**: predict exactly what a program prints, then see the explanation and run it
- **Practice in your IDE** at the end of each lesson: bigger programs to write and programs to read. Students
  check themselves with extra test cases, then can open two hints, and only then, after a short
  "before you look" checklist, a backup solution with common mistakes and a follow-up challenge
- Quizzes and interactive labs; progress saved in the browser (no accounts)

## Development

```bash
python3 -m unittest discover tests     # server tests + checks every exercise answer (needs Node 22+ and g++)
node tests/e2e/smoke.mjs               # browser smoke test (needs Node 22+ and Google Chrome)
```

See [CLAUDE.md](CLAUDE.md) for the project layout, conventions and how to write a new lesson.

## Publishing

Every push to `main` runs [`.github/workflows/pages.yml`](.github/workflows/pages.yml): it downloads the pinned
compiler, runs all the tests (every published answer is checked with the same compiler students use) and
publishes `web/` to GitHub Pages.

## Security

Student code never leaves the student's browser: it is compiled and run inside the page, in WebAssembly, which
has no access to their files. The local server only serves static files and never runs code.
