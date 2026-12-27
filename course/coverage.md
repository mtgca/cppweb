# Topic coverage

Source: **S** + number = item in the [master syllabus](syllabus/CMP-1011-master.md) · **D** = earlier slides · **N** = added by us.
Status: `done` (in a published lesson) · `planned` · `dropped` (say why).

The earlier slides have **not been reviewed yet**, so there are no D topics so far.

## Lesson order

| # | Lesson | Topics | Source | Status |
|---|---|---|---|---|
| 0 | Your first program | editing, compiling, running; the skeleton of a program; the IDE | N (course description, learning outcome 2) | planned |
| 1 | Variables and data types | memory, `int` `double` `char` `bool` `string`, assignment, `const`, basic `cin` | S1 | done |
| 2 | Operators and expressions | arithmetic, integer division, `%`, precedence, `++`, conversions | S2 | planned |
| 3 | Formatted input and output | `getline`, `setw`, `setprecision` | N | planned |
| 4 | Decisions | comparison and logical operators, `if`, `else`, `switch` | S2, S3 | planned |
| 5 | Loops | `while`, `do-while`, `for`, counters, accumulators, nested loops | S4 | planned |
| 6 | Functions | parameters **by value**, `return`, `void`, scope | S5 | planned |
| 7 | Introduction to classes and objects | class, object, attributes, methods, constructor; `public`/`private` | S6 | planned |
| 8 | Arrays | indices, traversal, searching, sorting, matrices | S7 | planned |
| 9 | Pass by reference | `&` parameters, swap, several results, `const &`, arrays as parameters | S8 | planned |
| 10 | Vectors | `vector<int>`, `push_back`, `size()`, `[]` and `.at()`, range `for`, copying vs `&` and `const &`; mention `std::array` | N | planned |
| 11 | Character strings | `char` arrays, `'\0'`, `string` operations | N | planned |
| 12 | Introduction to pointers | addresses, `&x`, `*p`, `nullptr`, pointers and arrays | S9 | planned |
| 13 | Introduction to dynamic memory | `new`, `delete`, `new[]`, `delete[]`, stack and heap, leaks, how `vector` does this for you | S9 | planned |

## Why this order

It follows the syllabus order (S1 to S9).

- **By value (6) and by reference (9) are separate lessons.** First students learn what a function is, with one simple
  rule: the function gets a *copy*. Lesson 6 ends with a swap function that doesn't work; lesson 9 opens with that
  same function and fixes it.
- **Classes (7) come right after functions**: a method is a function that lives with the data it uses. Coming before
  arrays, the examples stay small, and lesson 8 can then include an array of objects.
- **Pass by reference (9) comes after arrays**, so students can contrast ordinary parameters, which are copied, with
  arrays, whose elements a function *can* change. Lesson 12 explains why.
- **Vectors (10) come after classes and pass by reference**: `v.push_back(5)` is calling a method on an object, and a
  vector passed by value is copied whole, unlike an array, so `&` and `const &` have a real use. Classic arrays stay
  first (8): the syllabus requires them, and pointers and `new int[n]` build on them.
- **Pointers (12) and dynamic memory (13) are separate**: first the address of a variable that already exists, then
  memory requested with `new`. Lesson 13 teaches `delete` together with `new`, although the syllabus only names `new`.

## Decisions about the earlier slides

The slides (LaTeX, one file per topic) were adapted from a **C** course, so check every topic for C habits before using it.

| Topic in the slides | Decision |
|---|---|
| Structs | `dropped`: replaced by the introduction to classes (7). Turn examples with structs into classes. |
| Arrays of structs | Becomes arrays of objects (8). |
| `std::vector`, `std::array` | `vector` gets its own short lesson (10); `std::array` is only mentioned, to avoid three ways of storing a list. |
| Files | Optional: not in the syllabus, taught only if there is time. No lesson number yet. |
| C idioms (`printf`/`scanf`, `#define` constants, `malloc`/`free`, passing pointers to imitate pass by reference) | Use the C++ form: `cout`/`cin`, `const`, `new`/`delete`, `&` parameters. |

## Left for the second course

Classes and dynamic memory are **introductions**; the second course goes deeper. Out of scope here:

- Classes: inheritance, polymorphism, operator overloading, destructors, copy constructors, templates.
- Dynamic memory: linked structures, smart pointers, classes that manage their own memory.

## Open questions

- Does formatted input/output (3) deserve a full lesson, or should it be split between lessons 1 and 2?
