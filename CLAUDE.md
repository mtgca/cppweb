# CLAUDE.md

Interactive C++ course ("C++ from Scratch") for first-year university CS students with **no prior
programming experience**, plus a free-form playground. Students run real C++ **entirely in their browser**:
clang compiled to WebAssembly turns each program into WebAssembly and runs it in the page. The site is static
and is published on GitHub Pages; a small Python server is only for working on it locally.

## Purpose

This is **not a replacement for an IDE**. It shows concepts interactively (visuals, step-by-step memory,
tiny runnable programs, predict-the-output questions) so students understand them before writing bigger
programs in a real IDE. Keep in-browser code small and focused on one idea; anything that needs several
files, a debugger or a longer workflow belongs in the end-of-lesson IDE practice. Don't add IDE-like
features (projects, file trees, build settings) to the site.

## Language

**Everything in this repo is in English**: code, identifiers, comments, UI text, lesson content,
compiler-error explanations, commit messages and docs. The only exceptions are the official syllabus in
`course/syllabus/` and the instructor's material in `course/reference/`, which stay in their original language.
C++ examples use English variable names (`age`, `price`, `birthYear`).

## Layout

```
server/            Local development only, Python standard library only (no pip packages)
  __main__.py      CLI: python3 -m server [--port 8000] [--no-browser]; downloads the toolchain the first time
  app.py           HTTP: serves web/ as static files (it never runs code)
  vendor.py        Downloads the pinned in-browser C++ toolchain into web/vendor/ (python3 -m server.vendor)
web/               Everything the browser loads; served at "/" (GitHub Pages publishes this folder)
  vendor/          clang for WebAssembly + WASI shim (~100 MB); downloaded, ignored by git
  index.html       Course home; the syllabus lives in assets/js/home.js (MODULES)
  lessons/         One self-contained HTML file per lesson: NN-slug.html
  playground/      Free-form editor (index.html, playground.css, playground.js)
  assets/css/      course.css (design tokens + all components), home.css
  assets/js/core/  Shared modules: dom, highlight, editor, api, diagnostics, progress, literals, memory, clipboard, confetti,
                   present (slides mode), cpp + cpp-compile-worker + cpp-run-worker (the in-browser compiler)
  assets/js/components/  One module per lesson component (see below)
  assets/js/lesson.js    Entry point for lesson pages; registers components by CSS class
course/            Planning, not served to students (see course/README.md)
  syllabus/        Official master syllabus (CMP-1011, Spanish); don't edit it
  coverage.md      Course map: order and why, schedule, one brief per lesson, status
  reference/       Instructor's old slides and notes; ignored by git, may be missing
tests/
  test_server.py   unittest: routes, path safety, no code execution, compiler files served
  test_lessons.py  unittest: compiles every exercise and checks every published answer
  wasm.py, wasm_runner.mjs  Runs C++ with the browser's own toolchain (cpp.js) under Node, for the tests
  native.py        Runs C++ with g++/clang++, for the IDE practice (students use a native compiler there)
  e2e/smoke.mjs    Headless-Chrome check of home, lesson 1 and playground
.github/workflows/pages.yml  On push to main: download toolchain, run all tests, publish web/ to GitHub Pages
```

## Commands

```bash
python3 -m server                       # run locally → http://localhost:8000/ (downloads web/vendor/ once)
python3 -m unittest discover tests      # server + lesson content tests (Node 22+ and g++/clang++ needed)
node tests/e2e/smoke.mjs                # browser smoke test (Node 22+, Google Chrome; CHROME=path to override)
```

Run both after changing the server, any JS module, or a lesson. Pushing to `main` publishes the site with
GitHub Actions, which runs the same tests first (with `REQUIRE_WASM=1`, so they can't be skipped).
`tests/test_lessons.py` compiles every exercise in `web/lessons/*.html` **with the browser's compiler**:
solutions must pass their tests, starters must compile and not already pass (bug-hunt starters may fail to
compile), and every "read the code" answer must equal the program's real output. Every other cell must compile
(or fail) and print the same in the browser as with g++/clang++ (`data-varies` on a `.runnable` skips the output
comparison, for cells that show garbage values on purpose). Every IDE-practice solution must reproduce its example
and test cases with the native compiler. Never publish an answer it hasn't verified.

## Running C++ in the browser

- `core/api.js` → `runCode(code, stdin, {std, onStatus})` resolves
  `{stage: "compile"|"run", ok, compile_output, stdout, stderr, exit_code, timeout}`; it rejects with `CompilerError`
  only if the compiler can't be loaded. Compiler messages name the file `main.cpp`; `core/diagnostics.js` parses
  `main.cpp:LINE:COL: error: …` (clang wording).
- The compiler (YoWASP clang, LLVM 22, `-std=c++17 -O0 -Wall -Wextra -fno-exceptions`) runs in a long-lived worker;
  each program runs in its own worker, stopped after 5 s or 64 KB of output. Crashes (division by zero, bad memory
  access, `abort`) print "💥 Runtime error: …" and return exit code −1.
- Differences from g++ on a PC, keep them in mind when writing lessons: it is a **32-bit** target (`sizeof(int*)`
  and `sizeof(long)` are 4), **exceptions are off** (`throw` doesn't compile; a failing `stoi` aborts), there is no
  segmentation fault (reading outside an array just reads other memory), and input is typed before the program runs.
- The first visit downloads ~27 MB (gzip); `lesson.js` and the playground start loading it while the student reads.
  Version pins and integrity hashes are in `server/vendor.py`; upgrading means changing them there.

## Constraints

- **Offline-first**: no CDNs, external fonts, analytics or third-party services: the compiler is served from the
  site itself (`web/vendor/`). No build step; JS is plain ES modules loaded with `<script type="module">`; Python uses
  only the standard library.
- **Scope**: the master syllabus, organized as the 15 lessons (0–14) of `course/coverage.md`. Structured programming plus
  two **introductions** that a second course develops: classes (lesson 10) and dynamic memory (14). No structs,
  inheritance, polymorphism, operator overloading, writing templates or smart pointers.
- **Order matters**: a lesson may only use what earlier lessons taught. Students *use* objects early (`string` from lesson 1,
  its operations from 3; `vector` from 8, read as “vector of int”) but don't write classes before 10. `vector` comes
  before classic arrays (12).
- **Public repo**: never commit anything from `course/reference/`, or copy its images or exam questions into lessons.
- Student progress and edited code live in `localStorage` (`course.progress.<lesson>`, `course.code.<lesson>.<id>`;
  present mode adds `course.present.<lesson>` and `course.present.zoom`).
  Renaming a `data-lesson`, `data-activity` or `data-id` resets students' saved state. Removing an activity is safe: the lesson saves
  how many of its *current* activities are done (`count`), and the home page shows that. If an exercise changes so much that
  old saved code no longer fits, give it a new id.

## Writing a lesson

Before writing, read the lesson's card in `course/coverage.md` (needs, minimum, core, misconceptions) and, if present, the related material in
`course/reference/`. The syllabus sets what is required; the slides are only a reference to spot missing topics, not a
structure to copy. After publishing, update the lesson's status in `coverage.md`.

1. Copy `web/lessons/01-variables.html` as `web/lessons/NN-slug.html`; set `<body data-lesson="NN-slug">`.
2. In `web/assets/js/home.js`, set `open: true` on the matching `MODULES` entry (the `id` must equal the file name).
3. Each section is `<section><h2 id="…" data-toc="Short title"><span class="num">N</span>Title</h2>…`;
   the sidebar table of contents is built automatically.

### Lesson structure

A "lesson" is one topic page (use that term, not "chapter"). Every lesson has:

- **Exercises inside the sections**, right after the idea they practice (aim for 1–3 per section),
  mixing both kinds below. They are small and conceptual, and **always include the answer**:
  - ✍️ **Write code** (`.exercise`): a tiny program, auto-checked against tests, with a `.solution` that is a
    **complete program** (it has a Copy button and replaces the cell's code when pasted). Explain *why* when the
    concept is subtle.
  - 🔍 **Read the code** (`.exercise.predict`): "what exactly does this print?", including programs that read
    input (`data-stdin`). The answer comes with an explanation, often a trace table (`table.trace`).
  - Both ask the student to try before revealing the answer, and the reveal button is a toggle
    ("Show solution/answer" ⇄ "Hide solution/answer") so the answer can be collapsed again. Keep both behaviors;
    they live in the shared components (`solution.js`, `predict.js`), so every lesson gets them automatically.
- **A final "Practice in your IDE" section** (before the summary) with bigger problems:
  `.ide-ex` cards to write programs (statement, example input/output, "Uses:" line, difficulty ★) and
  `.ide-ex.reading` cards with code-reading questions. Solutions are a **backup**, behind a help ladder
  (`.ide-help`, see Components):
  - 🧪 extra test cases, so students can check their own program without seeing any code;
  - 💡 Hint 1, a plan in words;
  - 💡 Hint 2, a skeleton with blanks or a partial trace;
  - 🔑 the solution, which unlocks only after both hints are opened and a "Before you look" checklist is ticked.

  Each step is a Show/Hide toggle. The solution is "one possible solution" with *why it works*, *common mistakes*
  and a *follow-up*. It has no Copy button: students type it themselves in the IDE. Reading answers give the output,
  a trace table and an answer to every question.
- A summary grid and the "next lesson" card.

### Present mode (slides for class)

Every lesson can be shown as slides for projecting in class: the "📽 Present" button in the top bar
(`core/present.js`) hides the table of contents and shows one slide at a time, with ←/→ (and PageUp/PageDown
for clickers), a section menu, A−/A+ zoom and full screen. Read mode (the scrolling page) stays the default.
Slides are built **automatically** from the direct children of each `<section>`, so lessons need no extra markup:

- `h2`, `h3` and `.ide-group` start a new slide and never end one;
- each interactive block (`.exercise`, `.quiz`, `.stepper`, `.namer`, `.runnable`, `.ide-ex`, or a block that contains
  `.boxlab`/`.typex`/`.anatomy`) gets a slide of its own, together with
  - its **intro**: the heading and the short `<p>` (≤ 300 characters) right before it, or the callout right before
    a `.runnable` (e.g. a 🐞 mistake followed by the cell that shows it);
  - its **follow-up**: the short `<p>`s right after it that **don't end in ":"** and the callouts right after it,
    except `.callout.bug` (a new mistake = a new topic). They are visible from the start: they are short, and
    a reveal step would cost students an extra click (step-by-step reveals belong to the exercise answers and
    the IDE help ladder, not to notes);
- the rest of the text is packed into as few slides as fit on the screen.

So keep each section's blocks as its direct children. A paragraph that introduces the next block ends with ":"
("Try it:", "Run it:"); one that comments on the block before it doesn't. A slide taller than the screen scrolls.

Exercises are numbered automatically ("Exercise N · ✍️ Write code"); `data-kind="🐞 Fix the code"` overrides the label.

### Components

Activated by class; anything with `data-activity="unique-id"` counts toward progress.

| Markup | Notes |
|---|---|
| `<div class="runnable" data-id="x" data-title="…" [data-stdin="…"] [data-varies]><script type="text/x-c++">…</script></div>` | Editable, runnable cell. `data-stdin` shows an input panel; `data-varies` marks output that differs between compilers on purpose. |
| `<div class="exercise" data-activity="ex-x">` + `<h3>`/`<p>` statement + `<script type="application/json" class="ex-tests">[{"stdin":"…","out":"…"}]</script>` + a `.runnable` (same id) + optional `<details class="hint">` + `<div class="solution"><script type="text/x-c++">full program</script><div class="explain">…</div></div>` | Write-code exercise. Output compared line by line, trailing whitespace ignored; the program must also end without an error (exit code 0). The starter must compile (warnings are OK) and must not already pass. |
| `<div class="exercise predict" data-activity="p-x" [data-stdin="…"]>` + statement + `<script type="text/x-c++">full program</script>` + `<script type="text/plain" class="expected">exact output</script>` + `<div class="explain">…</div>` | Read-the-code exercise: the student types the predicted output, checks it, reveals the answer, then can run the real program. |
| `<div class="stepper" data-activity="…">` + `text/x-c++` script + `application/json` script `{title, steps:[…]}` | Step fields: `line` (1-based, the line that *just ran*), `new: [name, type, value\|null, isConst?]` (or a list of them), `set: {name: value}`, `out`, `in` (typed input), `msg` (HTML). `null` value = uninitialized garbage. Next to `title`, `"ram": false` and `"vars": false` hide the memory strip and the variable boxes. |
| `<div class="quiz" data-activity="…">` with `.q`, `button.opt[data-ok]` / `button.opt[data-fb="why it's wrong"]`, `.explain` | Explain every wrong option. |
| `.namer` with `.nm[data-valid="1\|0"][data-why]` | Valid/invalid identifier sorter. |
| `.kwords` with `.kw[.int\|double\|char\|bool\|string]` > `<b>Group</b><div><code>word</code>…</div>` | Colored groups of reserved words (static; inside a `.figure`). |
| `.anatomy[data-parts='[[token, label, color, html], …]']` | Use typographic ’ inside the single-quoted attribute. |
| `.boxlab[data-name][data-init][data-presets]`, `.typex[data-start]` | Assignment lab (lessons 1 and 2) and type explorer (no lesson uses it now; its `char` tab is planned for lesson 3). |
| `pre.code` | Static highlighted code; escape `<` as `&lt;`. |
| `.callout.key\|warn\|bug\|idea`, `.figure`, `table.nice`, `table.trace`, `span.ty.int\|double\|char\|bool\|string` | Content blocks. |
| `.ide-intro`, `.ide-group`, `.ide-ex[.reading]` with `header > .pid + h3 + .level`, `.io` (`<div class="io"><div><b>Example input</b><pre>…</pre></div><div><b>Expected output</b><pre>…</pre></div></div>`), `.uses`, `ul.qs` | End-of-lesson IDE practice card (static markup, not counted as progress). |
| Inside an `.ide-ex`: `<script type="application/json" class="ide-tests">[{"stdin","out"}]</script>` (write cards, ≥ 2 cases; a program without input has only "Expected output" in `.io` and no `ide-tests`) + `<div class="ide-help">` with `<div class="hint">…</div>` (×2) and `<div class="answer" [data-expect="compile-error"]>` holding a `text/x-c++` complete program, a `text/plain .expected` output (reading cards) and a `.explain` | Help ladder (`idehelp.js`). `test_lessons.py` checks that the solution reproduces the example and every test case, and that a reading answer's program contains the code shown and prints `expected`, or fails to compile if marked so. A compile-error answer can add the repaired program (`<script type="text/x-c++" class="fixed">`, same lines) with its `.expected` output: the tests check it and that each repair is needed. |

New components: add `web/assets/js/components/<name>.js` exporting `init<Name>(el)` and register it in
`COMPONENTS` in `lesson.js`; put styles in `course.css`. Friendly compiler-error explanations are the
`RULES` list in `core/diagnostics.js` (match both g++ ‘ ’ and clang ' ' quoting).

## Teaching conventions

- Audience has never programmed: define every term the first time, one idea per section, short paragraphs.
- Cycle per concept: explain with an analogy/visual → **predict** (quiz or read-the-code) → **run/step through**
  → practice (write-code exercise). Then, at the end of the lesson, apply it all in the IDE.
- Target the classic misconceptions on purpose (e.g. `=` as equality, variables as formulas that update
  themselves, integer division, `'A'` vs `"A"`), and explain them in the answers.
- Each type has a fixed color everywhere (`--t-int` blue, `--t-double` violet, `--t-char` amber,
  `--t-bool` green, `--t-string` pink). Reuse it in SVGs and tags.
- Memory visuals use small decimal addresses starting at 1000 and pack variables without padding
  (a stated simplification; real addresses are hex). Keep this consistent through the pointers lesson.
- Examples compile cleanly with `-std=c++17 -Wall -Wextra` unless the point is to show a warning or error.
- Inline SVG for illustrations; no external images.
