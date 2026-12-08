# C++ from Scratch

An interactive C++ course for first-year students with no programming experience, plus a free-form
playground. Students edit and run real C++ in the browser: a small local server compiles the code with
the compiler installed on their machine. No internet connection or external services are needed.

It is **not a replacement for an IDE**. The course shows concepts interactively, with tiny programs that
illustrate one idea at a time, so that students can then build bigger programs and harder exercises in a
real IDE. Each lesson ends with exactly that: problems to solve in the IDE.

## Quick start

```bash
python3 -m server
```

This opens the course at http://localhost:8000/. The playground is at http://localhost:8000/playground/.
Options: `--port 9000`, `--no-browser`.

### Requirements

- Python 3.9+ (no extra packages)
- A C++ compiler:
  - macOS: `xcode-select --install`
  - Linux: `sudo apt install g++`
  - Windows: MinGW-w64 / MSYS2 (with `g++` on the PATH)

## What's inside

| Path | Contents |
|---|---|
| `server/` | Python backend: serves `web/` and the `/api/run` compile-and-run endpoint |
| `web/index.html` | Course home and syllabus |
| `web/lessons/` | One HTML file per lesson |
| `web/playground/` | Free-form editor with stdin, examples and file open/download |
| `web/assets/` | Shared CSS and JavaScript modules (editor, step-by-step visualizer, quizzes, …) |
| `tests/` | Server tests and a headless-browser smoke test |

### Course syllabus

0. Your first program · 1. Variables and data types · 2. Operators and expressions ·
3. Formatted input and output · 4. Decisions · 5. Loops · 6. Functions · 7. Arrays ·
8. Character strings · 9. Introduction to pointers

Structured programming only; object-oriented programming is out of scope. Lesson 1 is available.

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
python3 -m unittest discover tests     # server tests + checks every exercise answer
node tests/e2e/smoke.mjs               # browser smoke test (needs Node 22+ and Google Chrome)
```

See [CLAUDE.md](CLAUDE.md) for the project layout, conventions and how to write a new lesson.

## Security

The server listens only on `127.0.0.1` and rejects requests from other web pages, but it runs code
**without a sandbox**. Use it on your own machine for your own code; never expose it on a network.
