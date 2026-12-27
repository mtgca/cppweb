# Course map and topic coverage

The plan for the whole course: agree on it here first, then build it lesson by lesson.

- **Official source:** [master syllabus](syllabus/CMP-1011-master.md). `S1`–`S9` are its content items.
- **References:** earlier slides (`reference/slides/`, local only) and the
  [codes_cplusplus](https://github.com/mtgca/codes_cplusplus) snippets. Both come from a course adapted from C, so
  they are a source of ideas and exercises, not a structure to follow.
- **The site is behind this file.** `home.js`, `README.md` and `CLAUDE.md` still describe the previous 14-lesson plan.
  This map wins; update them when implementation starts.

## 1. Course map

| # | Lesson | Big idea | Syllabus | Hours | Status |
|---|---|---|---|---|---|
| | **A. Think and compute** | | | | |
| 0 | Your first program | A program is a precise list of steps | base | 2 | planned |
| 1 | Variables and data types | Memory keeps values that have a name and a type | S1 | 3 | published, to revise |
| 2 | Operators and expressions | The types decide the result | S1, S2 | 3 | planned |
| 3 | Text, input and output | Programs talk to people | S1 | 2 | planned |
| | **B. Control the flow** | | | | |
| 4 | Decisions | The program chooses a path | S2, S3 | 3 | planned |
| 5 | Repeating with `while` | Repeat until something happens | S4 | 3 | planned |
| 6 | Repeating with `for` | Repeat a known number of times; walk through a sequence | S4 | 4 | planned |
| | **C. Organize programs** | | | | |
| 7 | Functions | Give a name to a piece of work; it receives copies | S5 | 4 | planned |
| 8 | Lists with `vector` | One name, many values | S7 | 3 | planned |
| 9 | Pass by reference | Let a function work on the original | S8 | 2 | planned |
| 10 | Classes and objects | Design your own type: data plus what it can do | S6 | 5 | planned |
| 11 | Sorting and tables | Algorithms on lists; rows and columns | S7 | 3 | planned |
| | **D. Under the hood** | | | | |
| 12 | Classic arrays | What a list looks like in memory | S7 | 2 | planned |
| 13 | Introduction to pointers | An address is a value too | S9 | 3 | planned |
| 14 | Introduction to dynamic memory | Ask for memory while running, and give it back | S9 | 2 | planned |

Total: 44 of the 48 contact hours; 4 are left for exams. **The hours are estimates**, to be adjusted after teaching it once.

**If time runs short**, cut in this order: matrices (11), inserting and deleting (11), `switch` details (4). Never cut
classes (10), pointers (13) or `new` (14): the syllabus names them.

**Optional topics:** recursion (one example at the end of lesson 7) and files (no lesson number; only if there is time).

## 2. Why this order

- **Use before design.** Students call `sqrt()` in lesson 2 and write their own functions in 7. In the same way they
  use objects (`string` in 3, `vector` in 8) and design their own classes in 10. By then the dot and the idea of a
  method are familiar.
- **Strings from the start, with no lesson of their own.** A string is the first sequence students walk through (6), so
  index 0, `s[i]` and `.length()` are known before `vector`.
- **`vector` before classic arrays.** It knows its size, grows and copies like any other value. A classic array loses
  its size when passed to a function, which only makes sense with pointers, so it is taught next to them.
- **Two loop lessons.** Loops are where many beginners get stuck. `while` comes first: it is just an `if` that repeats.
- **Classes after `vector`.** The need is real by then: three parallel lists (names, ages, grades) that get out of step
  become one `vector<Student>`. This changes the syllabus's order, not its content.
- **Classes before sorting.** Sorting doesn't need classes. The reason is time: if the course runs late, the topics that
  get cut are the ones the syllabus doesn't name. Sorting students by grade is also extra practice with classes.

## 3. Lesson cards

Each card is the brief for building that lesson. **Core** must be taught; **Optional** can be skipped.

### 0. Your first program
- **Students can:** describe a solution as ordered steps, trace it by hand, and write, compile and run a program.
- **Core:** algorithm (precise, unambiguous, finite); input → process → output; pseudocode; basic flowchart symbols;
  source code, compiler, executable; `#include`, `main`, `cout`, `;`, comments; compile errors vs. logic errors; desk
  check (trace table); setting up the IDE.
- **Optional:** what CPU, memory and input/output devices do.
- **Misconceptions:** the computer guesses what I meant; if it compiles, it is correct.
- **Reuse:** drawing a square step by step; pass/fail algorithm.
- **Later:** `using namespace std` is a fixed line for now.

### 1. Variables and data types
- **Students can:** choose a type, declare, assign, read and print variables, and draw them in memory.
- **Core:** memory, declaration, initialization, assignment; `int`, `double`, `char`, `bool`, `string`; names; `const`;
  basic `cin`; uninitialized variables.
- **Misconceptions:** `=` means equality; variables update themselves like formulas; `'A'` is the same as `"A"`.
- **To revise:** move "The average trap" to lesson 2, and "The next letter" and "To upper case" to lesson 3. The lesson is
  long, and those need ideas taught there.
- **Later:** string operations (3), number limits (2).

### 2. Operators and expressions
- **Students can:** predict the value **and the type** of an expression, and call library functions.
- **Core:** `+ - * /`, `%`, integer division, precedence and parentheses, `+=`, `++`/`--` as statements; conversions,
  truncation, `static_cast<double>`; `<cmath>`: `sqrt`, `pow`, `abs`; calling a function: arguments and result; limits
  of `int` (overflow) and of `double` (rounding).
- **Optional:** other sizes (`long long`, `float`), `sizeof`.
- **Misconceptions:** `1/2` is `0.5`; storing in a `double` fixes the division; `%` is a percentage.
- **Reuse:** splitting a date `yyyymmdd` with `/` and `%`; the expression `3/2 + 3.7`.
- **Later:** relational and logical operators are taught in 4, where they are used.

### 3. Text, input and output
- **Students can:** read words and full lines, build text and print aligned results.
- **Core:** `string`: joining with `+`, `.length()`, `s[0]`; first use of the word *object*; `char` as a number (ASCII),
  next letter, upper case; escapes `\n \t \" \\`; `cin >>` vs. `getline`; `cin.ignore()` between them; `fixed`,
  `setprecision`, `setw`.
- **Optional:** `stoi`, `stod`, `to_string`; `setfill`, `left`, `right`.
- **Misconceptions:** `cin >>` reads the whole line; `getline` "is skipped"; `'5'` is `5`; `setprecision` changes the variable.
- **Reuse:** the snippets on `cout`, `cin` and conversions.

### 4. Decisions
- **Students can:** write conditions and choose between two or more paths.
- **Core:** relational operators; `bool` expressions; `&&`, `||`, `!` and truth tables; `if`, `else`, `else if`; order of
  conditions; braces always; nested `if` and the dangling `else`; comparing strings with `==`; never comparing `double`
  with `==` (use a tolerance); `switch` with `break` and `default`.
- **Misconceptions:** `=` instead of `==`; `18 < age < 65`; a series of `if` equals `else if`; indentation groups lines;
  `if (...);`.
- **Reuse:** grade to letter, volume of a sphere or cylinder, days in a month.

### 5. Repeating with `while`
- **Students can:** repeat until a condition changes and read input safely.
- **Core:** `while`; the variable that must change; infinite loops; counter and accumulator; sentinel values; `do-while`;
  validating input: range and `cin.fail()` with `clear`/`ignore`; menus; trace tables.
- **Optional:** `while (cin >> x)`.
- **Misconceptions:** the condition is checked all the time, not once per turn; the sentinel gets added to the sum; `while (...);`.
- **Reuse:** sum of digits, numbers ending in -1, menu with factorial and sum.

### 6. Repeating with `for`
- **Students can:** choose between `for` and `while`, count the turns, and walk through a string.
- **Core:** the parts of a `for`; how many turns; counting down and by steps; walking through a string with `s[i]`; range
  `for` over a string; `break`, `continue`; nested loops; equivalence with `while`.
- **Misconceptions:** off by one (`<` or `<=`); `for (...);`; in nested loops both variables advance together.
- **Reuse:** star triangles, powers, maximum of a function, factorial with a loop (needed in 7).

### 7. Functions
- **Students can:** split a program into functions and follow a call step by step.
- **Core:** why (repeated code); definition, call, parameters, arguments, `return`, `void`; **by value: the function gets a
  copy**; local variables and scope; functions that call functions; prototypes; returning vs. printing.
- **Optional:** recursion, one example: the factorial from lesson 6, showing each call with its own copy of `n`. Not part
  of the required practice.
- **Misconceptions:** printing is returning; changing a parameter changes the caller's variable; same name means same variable.
- **Reuse:** combinations from factorials; the swap that doesn't work (ends the lesson, opens 9). Call it `swapValues`:
  with `using namespace std`, a call to `swap` can use the library's version and hide the mistake.

### 8. Lists with `vector`
- **Students can:** store many values and answer questions about them.
- **Core:** why (counters `c0`, `c1`, `c2`…); `vector<int>` read as "vector of int"; `[]`, `.size()`, `push_back`,
  `pop_back`; index `for` and range `for`; `.at()` vs. `[]` out of range; sum, average, count, search, minimum, maximum;
  vectors as parameters (copied) and as results.
- **Optional:** counting with a list of counters; mention that `std::array` exists.
- **Misconceptions:** the first index is 1; `v[v.size()]` is the last element; `v[i]` makes the vector grow; index vs. value.
- **Reuse:** minimum of grades, search in a list, reversed list.
- **Later:** inserting, deleting and sorting (11).

### 9. Pass by reference
- **Students can:** decide between a value, `&` and `const &`.
- **Core:** a reference is another name for the same variable; `swapValues` fixed; several results; filling a vector inside a
  function; `const &` to avoid copying; range `for` with `&`.
- **Misconceptions:** using `&` for everything; passing a literal to an `int&`; confusing it with the address operator (13).
- **Avoid:** imitating references with pointers, as the slides do. That appears once, as a comparison, in 13.

### 10. Classes and objects
- **Students can:** design a small class, create objects and keep them in a vector.
- **Core:** the problem of parallel lists; class vs. object; attributes; methods; `public` and `private`; constructor; a
  method that protects the data (rejects an invalid value); objects as parameters; `vector<Student>`.
- **Optional:** `this->`; `const` methods.
- **Misconceptions:** the class is the object; all objects share their attributes; every attribute needs a getter and a setter.
- **Reuse:** the `Animal` class without inheritance; struct exercises, rewritten as classes.
- **Later:** inheritance and the rest belong to the second course (section 6).

### 11. Sorting and tables
- **Students can:** reorder and edit a list, and work with rows and columns.
- **Core:** one sorting algorithm step by step (selection sort), first with numbers, then students by grade; inserting and
  deleting; `vector<vector<int>>`: walking by rows and columns, sums.
- **Optional:** bubble sort; inserting in a sorted list; library `sort`; matrix multiplication.
- **Misconceptions:** swapping without a helper variable; deleting while moving forward skips elements; mixing up row and column.

### 12. Classic arrays
- **Students can:** read and use fixed-size arrays and explain how they sit in memory.
- **Core:** `int a[5]`, initialization, fixed size; elements next to each other in memory; no bounds check; passing the array
  and its size to a function; `char` arrays and `'\0'`; comparison with `vector` and `string`.
- **Optional:** `int m[3][4]`; `sizeof(a) / sizeof(a[0])`.
- **Misconceptions:** an array knows its size; `a = b` copies it; `a == b` compares the contents.

### 13. Introduction to pointers
- **Students can:** draw and trace programs with addresses.
- **Core:** address of a variable `&x`; declaring `int* p`; `*p` to read and write; `nullptr`; pointer vs. reference; an array's
  name used as the address of its first element (explains 12).
- **Optional:** pointer arithmetic; `->` with objects.
- **Misconceptions:** `p` and `*p` are the same; the `*` in the declaration dereferences; an uninitialized pointer is safe.
- **Reuse:** the basic pointer snippets; swap with pointers, only to compare with 9.

### 14. Introduction to dynamic memory
- **Students can:** request memory, use it and release it.
- **Core:** stack and heap (simplified); `new`/`delete`; `new int[n]`/`delete[]` with `n` read from the user; leaks; dangling
  pointers; what `vector` does for you, and why to prefer it. The syllabus only names `new`, but `delete` is taught with it.
- **Misconceptions:** `delete` erases the pointer; memory is released when the pointer goes out of scope.

### Optional: files
- `ofstream` and `ifstream` used like `cout` and `cin`; checking that the file opened; reading until the end. Best as IDE
  practice, where students can see the file. Can go any time after lesson 8.

## 4. Threads across lessons

| Thread | How it grows |
|---|---|
| Strings | store (1) → join, read, convert (3) → compare (4) → walk through (6) → parameters (7) → `char` arrays (12) |
| Memory drawing | boxes (1) → one frame per call (7) → another name for the same box (9) → elements in a row (12) → arrows (13) → heap (14) |
| Objects | use `string` (3) → use `vector` (8) → design a class (10) |
| Tracing | desk check (0) → trace tables (5, 6) → calls (7) → addresses (13) |
| Safe input | `cin` (1) → `getline` (3) → range check (4) → repeat until valid (5) → inside a function (7) → inside a class (10) |

## 5. Traceability

### Syllabus → lessons

| Item | Lessons |
|---|---|
| S1 Elementary data types | 1, 2, 3 |
| S2 Operators | 2, 4 |
| S3 Conditionals | 4 |
| S4 Loops | 5, 6 |
| S5 Functions, by value | 7 |
| S6 Introduction to OOP: class, object, methods, attributes, constructor | 10 |
| S7 Arrays | 8, 11 (`vector`), 12 (classic arrays) |
| S8 Functions, by reference | 9 |
| S9 Introduction to pointers and dynamic memory (`new`) | 13, 14 |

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
- **Missing code:** the slides mention programs for files, searching, inserting, deleting, sorting and matrices that are
  not in the snippets repo. Write them from scratch.

## 6. Left for the second course

- **Classes:** inheritance, polymorphism, operator overloading, destructors, copy constructors, writing templates.
- **Dynamic memory:** linked structures, smart pointers, classes that manage their own memory.

## 7. Open questions

- Are the hours realistic? How many go to exams?
- Do sections share exams that follow the syllabus's order? If so, reconsider the place of classes (10).
- Does the second course expect classic arrays, sorting or recursion in more depth?
- To check before building: does the in-browser compiler handle files, and the exception from `.at()`?
