# Course map and topic coverage

The plan for the whole course: agree on it here first, then build it lesson by lesson.

- **Official source:** [master syllabus](syllabus/CMP-1011-master.md). `S1`–`S9` are its content items.
- **References:** earlier slides (`reference/slides/`, local only) and the
  [codes_cplusplus](https://github.com/mtgca/codes_cplusplus) snippets. Both come from a course adapted from C, so
  they are a source of ideas and exercises, not a structure to follow.
- **This file leads.** If the plan changes, change it here first, then update the lesson list in `home.js`, `README.md` and
  `CLAUDE.md`.

## 1. Course map

| # | Lesson | Big idea | Syllabus | Class hours | Status |
|---|---|---|---|---|---|
| | **A. Think and compute** | | | | |
| 0 | Your first program | A program is a precise list of steps | base | 2 | published |
| 1 | Variables and data types | Memory keeps values that have a name and a type | S1 | 2 | published |
| 2 | Operators and expressions | The types decide the result | S1, S2 | 3 | published |
| 3 | Text, input and output | Programs talk to people | S1 | 2 | planned |
| | **B. Control the flow** | | | | |
| 4 | Decisions | The program chooses a path | S2, S3 | 3 | planned |
| 5 | Repeating with `while` | Repeat until something happens | S4 | 3 | planned |
| 6 | Repeating with `for` | Repeat a known number of times; walk through a sequence | S4 | 3 | planned |
| | **C. Organize programs** | | | | |
| 7 | Functions | Give a name to a piece of work; it receives copies | S5 | 4 | planned |
| 8 | Lists with `vector` | One name, many values | S7 | 3 | planned |
| 9 | Pass by reference | Let a function work on the original | S8 | 2 | planned |
| 10 | Classes and objects | Design your own type: data plus what it can do | S6 | 4 | planned |
| 11 | Sorting and tables | Algorithms on lists; rows and columns | S7 | 2 | planned |
| | **D. Under the hood** | | | | |
| 12 | Classic arrays | What a list looks like in memory | S7 | 2 | planned |
| 13 | Introduction to pointers | An address is a value too | S9 | 2 | planned |
| 14 | Introduction to dynamic memory | Ask for memory while running, and give it back | S9 | 2 | planned |

**If time runs short**, cut in this order: tables (11), `char` arrays (12), `switch` details (4). Never cut the
**minimum** of a lesson that guarantees a syllabus item (section 6).

**Optional topics:** recursion (one example at the end of lesson 7) and files (no lesson number; only if there is time).

## 2. Why this order

- **Use before design.** Students call `sqrt()` in lesson 2 and write their own functions in 7. In the same way they
  use objects (`string` in 3, `vector` in 8) and design their own classes in 10. By then the dot and the idea of a
  method are familiar.
- **Strings from the start, with no lesson of their own.** A string is the first sequence students walk through (6), so
  index 0, `s[i]` and `.length()` are known before `vector`.
- **`vector` before classic arrays.** It knows its size, grows and copies like any other value. When a
  classic array is passed to a function, the function only gets the address of its first element, not its size. That only makes
  sense with pointers, so it is taught next to them.
- **Two loop lessons.** Loops are where many beginners get stuck. `while` comes first: it is just an `if` that repeats.
- **Classes after `vector`.** The need is real by then: three parallel lists (names, ages, grades) that get out of step
  become one `vector<Student>`. This changes the syllabus's order, not its content.
- **Classes before sorting.** Sorting doesn't need classes. The reason is time: if the course runs late, the topics that
  get cut are the ones the syllabus doesn't name. Sorting students by grade is also extra practice with classes,
  so it stays in Core.

## 3. Schedule

### Two kinds of contact time

| | Class (this course) | Exercise session (+EJ) |
|---|---|---|
| Time | Two sessions of 1 h 20 min a week for 16 weeks: about 42 h 40 min (the syllabus counts 48 h) | 16 sessions of 1 h 20 min, one a week, **after** that week's classes |
| Who | Course instructor | Another instructor |
| Purpose | Teach each idea, try it on the site and in the IDE, workshops, final project | Reinforcement and practice, **graded** |

**The class must stand on its own.** The sessions add practice; nothing in Core depends on them.

**The IDE practice is flexible, in every lesson.** It is done in class if there is time; if not, it is homework. So each lesson's
Minimum must be practiced on the site, inside its sections, and no lesson has to rush to reach the IDE.

**Lessons don't match sessions.** A 2-hour lesson is split between two sessions of 80 minutes, so each lesson needs natural places to
stop: a part ends with something achieved, and the next session opens with a 3 to 5 minute review. The class route in each lesson's card
marks them. The first sessions:

| Session | Content |
|---|---|
| 1 | Lesson 0, sections 1 to 6 (about 65 min); the rest for presenting the course and questions |
| 2 | Lesson 0, section 7 (20 min) and P1 or questions (10 min); first part of lesson 1 (50 min) |
| 3 | Second part of lesson 1 (about 60 min); first part of lesson 2 (20 min) |
| 4 | Second part of lesson 2 (65 min); extra practice or its P1 in the IDE with the time left |
| 5 | Third part of lesson 2 (37 min); start of lesson 3 |

### How the 48 class hours are used

| Use | Hours |
|---|---|
| Lessons 0–14, with IDE practice if there is time, and workshops 2 and 3 | 39 |
| Workshop 1 and review (also the only slack: the first thing to drop) | 1 |
| Three tests, 1.5 h each | 4.5 |
| Final project: launch (0.5 h) and defenses (3 h) | 3.5 |

These are estimates, to be adjusted after teaching the course once.

### Week by week

| Week | Class | Exercise session (reinforces) |
|---|---|---|
| 1 | 0; start 1 | First programs, reading compiler errors (0) |
| 2 | 1; start 2 | Variables and `cin` (1) |
| 3 | 2, 3 | Expressions, text and formatted output (2, 3) |
| 4 | 4 | Decisions; choosing test cases (4) |
| 5 | 5 | `while`, sentinels, validation (5) |
| 6 | 6 | `for`, nested loops (6) |
| 7 | **Workshop 1** and review (1 h); **test 1** (0–6); start 7 | Cumulative practice (0–6) |
| 8 | 7 | First functions (7) |
| 9 | Finish 7; start 8 | Splitting a program into functions (7) |
| 10 | 8, 9; **workshop 2**; start 10 | Lists and references (8, 9) |
| 11 | 10 | First class (10) |
| 12 | Finish 10; **workshop 3**; **project launch**; 11 | A class and a vector of objects (10) |
| 13 | **Test 2** (7–10); start 12 | Sorting (11) |
| 14 | 12, 13; start 14 | Classic arrays and pointers (12, 13) |
| 15 | 14; **project defenses** (1.5 h) | Dynamic memory (14) |
| 16 | **Project defenses** (1.5 h); **test 3** (11–14) | Cumulative practice (7–14) |

Each test comes after the session that practices its last topic.

### Grading

| Item | Weight |
|---|---|
| Independent work: homework and class workshops | 10% |
| Test 1 (lessons 0–6) | 22.5% |
| Test 2 (lessons 7–10) | 22.5% |
| Test 3 (lessons 11–14) | 22.5% |
| Final project, in groups of 3 | 22.5% |

- **Provisional:** the tests and the project share the other 90% equally for now. No item goes over the syllabus limit of 25%.
- **Why homework weighs little:** with AI tools, a finished program no longer shows that its author understands it. Homework
  and workshops are for practice; the grade comes from what students can do and explain in person.
- **Tests** therefore ask students to trace, predict, find mistakes and write short programs, like the exercises on the site.

### Workshops

Longer guided problems in the IDE, in pairs, that join several lessons. Workshops 2 and 3 close their lessons.

| # | After | Program | Joins |
|---|---|---|---|
| 1 | 6 | A menu that repeats, with validated input | 4, 5, 6 |
| 2 | 9 | Summary of a list of measurements, split into functions | 6, 7, 8, 9 |
| 3 | 10 | A class and a `vector` of its objects, with a menu: the seed of the project | 7, 8, 9, 10 |

### Final project

- **Who:** groups of 3.
- **What:** a small console application for an engineering or everyday problem that the group chooses.
- **Must have:** at least one class of their own with valid data, a `vector` of objects, functions, a menu, validated input,
  and one search, summary or sort.
- **Not required:** pointers, `new` or files. Lessons 12 to 14 are checked in test 3.
- **Steps:** launch (week 12) → one-page proposal (week 13) → program handed in before the defense → defense (weeks 15 and 16).
- **The defense counts the most** in the project's grade. Every member must be able to explain *any* part of the program, not
  only the one they wrote, and make a small change to it on the spot.
- **Time:** 3 h of defenses is about 12 groups at 15 minutes each.
- **Why:** it is direct evidence for the syllabus outcomes on building applications, communicating and working in a team.

### What this asks of the site

- Each lesson's IDE section offers a warm-up, two or three problems and a challenge. The instructor chooses what is done in
  class, if anything; the rest is homework.
- Solutions on the site are public, so **graded work needs different problems**: sessions, workshops, homework and tests. Keep
  them out of this public repo.
- Sessions use only what has been taught by that week.

## 4. Lesson cards

Each card is the brief for building that lesson.

- **Needs:** lessons that must come before. **Minimum:** what every student must be able to do at the end; it can be
  checked with one exercise.
- **Core** is taught in class. **Optional** can be skipped.
- Programs may only use what earlier lessons taught. If something must appear sooner, say so and give it as a fixed recipe.

### 0. Your first program
- **Needs:** nothing. **Minimum:** write, compile and run a program that prints three lines, and fix a missing `;`.
- **Students can:** describe a solution as ordered steps, trace it by hand, and write, compile and run a program.
- **Core:** algorithm (precise, unambiguous, finite); input → process → output; pseudocode; basic flowchart symbols;
  source code, compiler, executable; `#include`, `main`, `cout`, `;`, comments; compile errors vs. logic errors; desk
  check (trace table); first program in the IDE. Students install it that week, with the site as a backup.
- **Optional:** what CPU, memory and input/output devices do.
- **Misconceptions:** the computer guesses what I meant; if it compiles, it is correct.
- **Reuse:** drawing a square step by step; pass/fail algorithm.
- **Later:** `using namespace std` is a fixed line for now.
- **Class route (an estimate):** run and edit the greeting (5) → square, pass/fail plan and the limit 7 (20) → compiler, skeleton and
  stepper (15) → three lines, *Countdown* and *With and without quotes* (25) → **stop here in session 1** → missing `;` and the wrong area (20): 85 min, and the
  Minimum is done on the site. With the time left: P1 in the IDE, or the water and change quizzes, "One mistake, many messages" and
  *Three mistakes*. Homework: whatever is left, starting with P1.

### 1. Variables and data types
- **Needs:** 0. **Minimum:** declare, read and print variables of the right type, and trace an assignment.
- **Students can:** choose a type, declare, assign, read and print variables, and draw them in memory.
- **Core:** memory, declaration, initialization, assignment; `int`, `double`, `char`, `bool`, `string`; names; `const`;
  basic `cin`; uninitialized variables.
- **Misconceptions:** `=` means equality; variables update themselves like formulas; `'A'` is the same as `"A"`.
- **Later:** string operations and `char` as a number (3), `/`, conversions and number limits (2), comparisons (4), checking the input (5).
  One conversion is stated here as a fact, because `quantity * price` needs it: if one number is a `double`, the result is a `double`.
- **Class route (an estimate; 90 min essential):**
  - *End of session 2 (41 of 50 min), only `int`:* why variables and the land program (5) → declaration, names and *A square* (13) → memory (3) →
    assignment: the box, `x = x + 1` and *Trace the boxes* (12) → copying and *Does total update by itself?* (8) → **stop here**, at
    "Halfway: what you can do now". With time left: *Spaces and quotes*, *A basket of fruit*.
  - *Start of session 3 (49 of 60 min):* *Coins*, on paper (4) → types and *Student profile* (15) → `cin` and *An order* (17) → constants and
    *Price with tax* (6) → a variable without a value and *Three mistakes* (7). With time left: "All the types in memory", *Area and
    perimeter of a rectangle*, *Swap two variables* or P1 in the IDE. Short of time: *Price with tax* and *Three mistakes* go home.
  - *The Minimum is done on the site:* *A square*, *Student profile* (declare, print), *Trace the boxes* (trace), *An order* (read).
  - *Homework:* whatever is left, starting with P1 and P2.

### 2. Operators and expressions
- **Needs:** 1. **Minimum:** predict the value and type of an expression with `/`, `%` and mixed types.
- **Students can:** predict the value **and the type** of an expression, and call library functions.
- **Core:** `+ - * /`, `%`, integer division, precedence and parentheses, `+=`, `++`/`--` as statements; conversions,
  truncation, `static_cast<double>`; `<cmath>`: `sqrt`, `pow`, `abs`, `round`; calling a function: arguments and result; limits
  of `int` and of `double` (rounding). Overflow and integer division by zero are errors: never ask to predict their output.
- **Why `round`:** `0.29 * 100` is a little less than 29, so an `int` stores 28. Amounts in cents need it (P4).
- **Optional:** `long long`, in a note.
- **Misconceptions:** `1/2` is `0.5`; storing in a `double` fixes the division; `%` is a percentage; `*` goes before `/`; `sqrt(x);` changes `x`.
- **Careful:** an overflow with variables gives **no warning**, and an integer division by zero doesn't always stop the program: the site stops it,
  but a Mac with an Apple processor prints a number (tested). The `overflow` cell has `data-varies`.
- **Left out:** `.typex` (its bits, `char` codes and `bool` distract here; `.boxlab` shows the limit of `int`), `sizeof` and `float` (lesson 1 covers
  sizes), `short`, `unsigned`, C-style casts and trigonometry.
- **Later:** relational and logical operators are taught in 4, where they are used.
- **Class route (an estimate; 122 min essential):**
  - *End of session 3 (20 min):* value and type (4) → integer division, its stepper and *Integers or decimals?* (16) → **stop here**, at "First stop".
  - *Session 4 (65 of 80 min):* *A book to read*, on paper (4) → `%` and *Hours and minutes* (18) → order and *One step at a time* (15) → conversions,
    `static_cast` and *The average trap* (28) → **stop here**, at "Second stop". With time left: *Celsius to Fahrenheit* or P1 in the IDE.
  - *Start of session 5 (37 min):* *Almost the same*, on paper (3) → shortcuts (8) → functions and *How long is the ladder?* (16) → limits (10).
    Short of time: *Follow the points* and the ladder go home.
  - *The Minimum is done on the site, by the second stop:* the two "value and type" quizzes, *Integers or decimals?*, *Hours and minutes*, *The average trap*.
  - *Homework:* whatever is left, starting with P1 and P2.

### 3. Text, input and output
- **Needs:** 1, 2. **Minimum:** read a number and then a full line, and print a result with two decimals.
- **Students can:** read words and full lines, build text and print aligned results.
- **Core:** `string`: joining with `+`, `.length()`, `s[0]` (it must exist); first use of the word *object*; `char` as a number (ASCII),
  next letter, upper case; escapes `\n \t \" \\`; `cin >>` vs. `getline`; mixing them; `fixed`,
  `setprecision`, `setw`.
- **Mixing `cin >>` and `getline`:** plain `cin.ignore()` drops one character only, so a space after the number breaks it. Use
  `cin.ignore(1000, '\n')` as a fixed recipe: "skip the rest of the line".
- **Accents:** `ñ` and `á` take two positions in a string (`string("ñ").length()` is 2). Say it once, and keep exercises that
  use `s[i]` or `.length()` in plain letters.
- **Optional:** `stoi`, `stod`, `to_string`; `setfill`, `left`, `right`.
- **Misconceptions:** `cin >>` reads the whole line; `getline` "is skipped"; `'5'` is `5`; `setprecision` changes the variable.
- **Reuse:** the snippets on `cout`, `cin` and conversions.
- **Ready-made, from the first version of lesson 1** (`git show 13ce8b6:web/lessons/01-variables.html`): the `char` cell, the quiz on `'A' + 1`
  (`q-char`), *The next letter* (`ex-char`), and the IDE cards *To upper case* (P4) and *Letters and numbers* (R2). The `char` tab of the
  type explorer (`.typex`) shows the ASCII codes.

### 4. Decisions
- **Needs:** 2, 3. **Minimum:** write an `if` / `else if` / `else` with correct limits and test each path.
- **Students can:** write conditions and choose between two or more paths.
- **Core:** relational operators; `bool` expressions; `&&`, `||`, `!` and truth tables; `if`, `else`, `else if`; order of
  conditions; short-circuit (`d != 0 && n / d > 2`); braces always; nested `if` and the dangling `else`; comparing strings with `==`; comparing
  calculated `double` values with a tolerance instead of `==`; variables declared inside a block; `switch` with `break` and `default`.
- **Misconceptions:** `=` instead of `==`; `18 < age < 65`; a series of `if` equals `else if`; indentation groups lines;
  `if (...);`.
- **Reuse:** grade to letter, volume of a sphere or cylinder, days in a month.

### 5. Repeating with `while`
- **Needs:** 4. **Minimum:** write a loop with a sentinel, and one that repeats until the input is in range.
- **Students can:** repeat until a condition changes and read input safely.
- **Core:** `while`; the variable that must change; infinite loops; counter and accumulator; sentinel values; `do-while`;
  validating input: repeat until it is in range; `while (cin >> x)`: stop when a reading fails; trace tables.
- **Optional:** recovering from letters where a number was expected, with `cin.fail()`, `clear` and `ignore`. **Careful:** on the
  site the input is written beforehand, and a loop that retries after it runs out never ends. Leave this for the IDE.
- **Misconceptions:** the condition is checked all the time, not once per turn; the sentinel gets added to the sum; `while (...);`.
- **Reuse:** sum of digits, numbers ending in -1.

### 6. Repeating with `for`
- **Needs:** 4, 5. **Minimum:** write a `for` with the right number of turns and walk through a string.
- **Students can:** choose between `for` and `while`, count the turns, and walk through a string.
- **Core:** the parts of a `for`; how many turns; counting down and by steps; walking through a string with `s[i]`; range
  `for` over a string; the counter only exists inside the loop; `break`; nested loops; equivalence with `while`.
- **Optional:** `continue`.
- **Misconceptions:** off by one (`<` or `<=`); `for (...);`; in nested loops both variables advance together.
- **Reuse:** star triangles, powers, maximum of a function, factorial with a loop (needed in 7), the menu with
  factorial and sum (it uses `for`, so not before; good for workshop 1).

### 7. Functions
- **Needs:** 6. **Minimum:** write and call a function with parameters and `return`, and explain why the caller's variable doesn't change.
- **Students can:** split a program into functions and follow a call step by step.
- **Core:** why (repeated code); definition, call, parameters, arguments, `return`, `void`; **by value: the function gets a
  copy**; local variables and scope; functions that call functions; prototypes; returning vs. printing.
- **Optional:** recursion, one example: the factorial from lesson 6, showing each call with its own copy of `n`. Not part
  of the required practice.
- **Misconceptions:** printing is returning; changing a parameter changes the caller's variable; same name means same variable.
- **Reuse:** combinations from factorials; the swap that doesn't work (ends the lesson, opens 9). Call it `swapValues`:
  with `using namespace std`, a call to `swap` can use the library's version and hide the mistake.

### 8. Lists with `vector`
- **Needs:** 6, 7. **Minimum:** fill a vector from input and compute its average and maximum, also when it is empty.
- **Students can:** store many values and answer questions about them.
- **Core:** why (counters `c0`, `c1`, `c2`…); `vector<int>` read as "vector of int"; `[]`, `.size()`, `push_back`;
  index `for` and range `for`; `.at()` vs. `[]` out of range; sum, average, count, search, minimum, maximum;
  the empty list (no average, no maximum); vectors as parameters (copied) and as results.
- **Out of range:** on the site, `v.at(5)` stops the program with a clear message, while `v[5]` prints something and goes on. Show
  both, but never ask to predict what `v[5]` prints.
- **Optional:** `pop_back`; counting with a list of counters; mention that `std::array` exists.
- **Misconceptions:** the first index is 1; `v[v.size()]` is the last element; `v[i]` makes the vector grow; index vs. value.
- **Reuse:** minimum of grades, search in a list, reversed list.
- **Later:** sorting (11).

### 9. Pass by reference
- **Needs:** 7, 8. **Minimum:** choose between a value, `&` and `const &`, and write `swapValues`.
- **Students can:** decide between a value, `&` and `const &`.
- **Core:** a reference is another name for the same variable; `swapValues` fixed; several results; filling a vector inside a
  function; `const &` to avoid copying; range `for` with `&`.
- **Misconceptions:** using `&` for everything; passing a literal to an `int&`; confusing it with the address operator (13).
- **Avoid:** imitating references with pointers, as the slides do. That appears once, as a comparison, in 13.

### 10. Classes and objects
- **Needs:** 7, 8, 9. **Minimum:** write a class with private data, a constructor and a method that keeps the data valid.
- **Students can:** design a small class, create objects and keep them in a vector.
- **Core:** the problem of parallel lists; class vs. object; attributes; methods; `public` and `private`; constructor; a
  method that protects the data (rejects an invalid value); objects as parameters; `vector<Student>`.
- **`const`:** if an object is passed by `const &`, the methods it calls must be `const`. Teach it at that point.
- **Optional:** `this->`; initializer list in the constructor.
- **Misconceptions:** the class is the object; all objects share their attributes; every attribute needs a getter and a setter.
- **Reuse:** struct exercises, rewritten as classes. The `Animal` class (59) is only a syntax reference: its setters accept anything.
- **Later:** inheritance and the rest belong to the second course (section 7).

### 11. Sorting and tables
- **Needs:** 8, 9, 10. **Minimum:** trace and write a selection sort.
- **Students can:** sort a list and work with rows and columns.
- **Core:** one sorting algorithm step by step (selection sort), first with numbers, then a `vector<Student>` by
  grade; tables with `vector<vector<int>>`: walking by rows and columns.
- **Optional:** inserting and deleting; bubble sort; library `sort`; sums by row and column; matrix multiplication.
- **Misconceptions:** swapping without a helper variable; deleting while moving forward skips elements; mixing up row and column.

### 12. Classic arrays
- **Needs:** 8, 9. **Minimum:** declare and walk through an `int` array without going past its end.
- **Students can:** read and use fixed-size arrays and explain how they sit in memory.
- **Core:** `int a[5]`, initialization, fixed size; elements next to each other in memory; no bounds check; passing the array
  and its size to a function (it receives the original; 13 explains why); `char` arrays and `'\0'`; comparison with `vector` and `string`.
- **Optional:** `int m[3][4]`; `sizeof(a) / sizeof(a[0])`.
- **Misconceptions:** an array knows its size; `a = b` copies it; `a == b` compares the contents.

### 13. Introduction to pointers
- **Needs:** 9, 12. **Minimum:** draw and trace a program with `&x` and `*p`.
- **Students can:** draw and trace programs with addresses.
- **Core:** address of a variable `&x`; declaring `int* p`; `*p` to read and write; `nullptr`; pointer vs. reference; an array's
  name used as the address of its first element (explains 12).
- **Careful:** in the browser a pointer takes 4 bytes, and 8 on students' computers. Don't build exercises on its size.
- **Optional:** pointer arithmetic; `->` with objects.
- **Misconceptions:** `p` and `*p` are the same; the `*` in the declaration dereferences; an uninitialized pointer is safe.
- **Reuse:** the basic pointer snippets; swap with pointers, only to compare with 9.

### 14. Introduction to dynamic memory
- **Needs:** 8, 13. **Minimum:** request an array with `new`, use it and release it.
- **Students can:** request memory, use it and release it.
- **Core:** stack and heap (simplified); `new`/`delete`; `new int[n]`/`delete[]` with `n` read from the user and checked; leaks; dangling
  pointers; what `vector` does for you, and why to prefer it. The syllabus only names `new`, but `delete` is taught with it.
- **Misconceptions:** `delete` erases the pointer; memory is released when the pointer goes out of scope.

### Optional: files
- `ofstream` and `ifstream` used like `cout` and `cin`; checking that the file opened; reading until the end. **Only in the
  IDE:** the in-browser compiler can't open files (tested). It can go any time after lesson 8, or as an extra in the project.

## 5. Threads across lessons

| Thread | How it grows |
|---|---|
| Strings | store (1) → join and read (3) → compare (4) → walk through (6) → parameters (7) → `char` arrays (12) |
| Memory drawing | boxes (1) → one frame per call (7) → another name for the same box (9) → elements in a row (12) → arrows (13) → heap (14) |
| Objects | use `string` (3) → use `vector` (8) → design a class (10) |
| Tracing | desk check (0) → trace tables (5, 6) → calls (7) → addresses (13) |
| Safe input | assume it is valid (1) → `getline` (3) → range check (4) → repeat until valid (5) → inside a function (7) → inside a class (10) |
| Testing and debugging | read the first compiler error (0) → one test per path (4) → zero, one and many turns (5, 6) → follow a call in the debugger (7) → the empty list (8) → invalid data (10) |

## 6. Traceability

### Syllabus → lessons

**Guaranteed in** is the lesson whose Minimum covers the item; the others reinforce it.

| Item | Guaranteed in | Reinforced in |
|---|---|---|
| S1 Elementary data types | 1 | 2, 3 |
| S2 Operators | 2 (arithmetic), 4 (relational and logical) | 5, 6 |
| S3 Conditionals | 4 | 5 |
| S4 Loops | 5, 6 | 8, 11 |
| S5 Functions, by value | 7 | 8 |
| S6 Introduction to OOP: class, object, methods, attributes, constructor | 10 | 11 |
| S7 Arrays | 12 (classic arrays) | 8, 11 (`vector`) |
| S8 Functions, by reference | 9 | 10, 11 |
| S9 Introduction to pointers and dynamic memory (`new`) | 13, 14 | |

### Earlier material → decision

| Slides / snippets | Decision |
|---|---|
| `01_intro`, `02_diagramas` | Use the ideas, much shorter (0) |
| `03_introC`, `04_tipos` / 00–09 | Adapt: split between 0, 1, 2 and 3; `const` instead of `#define`, `double` by default |
| `05_condicionales` / 10–21 | Use: good list of common mistakes (4) |
| `06_iterativas` / 21–33 | Use: split between 5 and 6 |
| `07_estructuras` / 34–35 | Drop structs; reuse the exercises as classes (10) |
| `08_funciones` / 48–52 | Use (7); recursion optional |
| `09_vectores` / 36–47 | Rewrite: the slides still use `printf`/`scanf`; `vector` first (8, 11), classic arrays later (12) |
| `10_punteros` / 53–58 | Adapt: references go to 9, pointers to 13 |
| `11_archivos` | Optional |
| Snippet 59 (class) / 60 (inheritance) | Use in 10 / leave for the second course |

- **Drop:** `typedef`, `#define` constants, `printf`/`scanf`, `malloc`/`free`, endianness, binary and hexadecimal literals.
- **Change the examples:** Spanish ID numbers (DNI), "youngest woman and oldest man", and the four seasons. Prefer
  situations close to students in Ecuador.
- **Code that exists:** search (37), minimum (40), inserting and deleting in a `vector` (43), 2D arrays (47).
- **Code to write:** sorting, files, matrix multiplication and a recursive factorial. The slides mention them, but they are not in
  the snippets repo (51 is named "recursividad" and has no recursion; 58 is empty).
- **Check before copying:** some comments are wrong. In 43, `vector<int>(2)` is described as uninitialized, but it holds two zeros.

## 7. Left for the second course

- **Classes:** inheritance, polymorphism, operator overloading, destructors, copy constructors, writing templates.
- **Dynamic memory:** linked structures, smart pointers, classes that manage their own memory.

## 8. Open questions

- The plan in section 3 adds up to 48 h, but two sessions of 1 h 20 min a week give about 42 h 40 min. Where do the other 5 h 20 min come
  from? Tests and defenses planned as 1.5 h don't fit in one session either.
- Exercise sessions are graded: where does that grade go? The 100% above doesn't include it.
- How is the 10% split between homework and workshops? How much of the project's grade is the defense, and is it individual?
- How many groups are there? With more than 12, the defenses need more time.
- Who writes the graded problems for the exercise sessions, and who tells that instructor how far the class got?
- Do sections share tests that follow the syllabus's order? If so, reconsider the place of classes (10).
- Does the second course expect classic arrays, sorting or recursion in more depth?
