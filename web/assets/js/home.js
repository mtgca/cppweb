/* Course home page: renders the syllabus with each lesson's progress. */
import { $ } from "./core/dom.js";
import { highlight } from "./core/highlight.js";
import { canRunCode } from "./core/api.js";

// To publish a lesson: create web/lessons/<id>.html and set `open: true` here.
const MODULES = [
  { n: 0, id: "00-first-program", t: "Your first program", d: "What programming is, what a compiler does, and how to write, compile and run a program.", c: ["main", "cout", "#include", "compile"], open: true },
  { n: 1, id: "01-variables", t: "Variables and data types", d: "How the computer stores data: memory, declaration, assignment and reading input with cin.", c: ["int", "double", "char", "string", "bool", "const", "cin"], open: true },
  { n: 2, id: "02-operators", t: "Operators and expressions", d: "Arithmetic, integer division, remainder, precedence, type conversions and math functions.", c: ["+ - * /", "%", "static_cast", "sqrt"], open: true },
  { n: 3, id: "03-text", t: "Text, input and output", d: "Joining and reading text, characters as numbers, and presenting results neatly.", c: ["string", "getline", "'\\n'", "setprecision"] },
  { n: 4, id: "04-decisions", t: "Decisions", d: "Making the program choose which path to follow based on a condition.", c: ["if", "else", "&& || !", "switch"] },
  { n: 5, id: "05-while", t: "Repeating with while", d: "Repeating until something happens: counters, accumulators, sentinels and input validation.", c: ["while", "do-while", "sum += x"] },
  { n: 6, id: "06-for", t: "Repeating with for", d: "Repeating a known number of times, walking through a text and nesting loops.", c: ["for", "i++", "s[i]", "break"] },
  { n: 7, id: "07-functions", t: "Functions", d: "Splitting a problem into parts: parameters passed by value, return values and scope.", c: ["void", "return", "parameters", "scope"] },
  { n: 8, id: "08-vectors", t: "Lists with vector", d: "Storing many values under one name: walking through them, searching, and finding the largest.", c: ["vector<int>", "push_back", "size()", "v[i]"] },
  { n: 9, id: "09-references", t: "Pass by reference", d: "Functions that work on the original variable instead of a copy.", c: ["int& x", "const &", "swap"] },
  { n: 10, id: "10-classes", t: "Classes and objects", d: "Designing your own types: attributes, methods and constructors, and lists of objects.", c: ["class", "public", "private", "constructor"] },
  { n: 11, id: "11-sorting", t: "Sorting and tables", d: "Putting a list in order, step by step, and working with rows and columns.", c: ["selection sort", "swap", "t[i][j]"] },
  { n: 12, id: "12-arrays", t: "Classic arrays", d: "What a list looks like in memory: fixed size, one element next to another.", c: ["int a[5]", "char[]", "'\\0'"] },
  { n: 13, id: "13-pointers", t: "Introduction to pointers", d: "Memory addresses, the & operator, dereferencing with *, and pointers with arrays.", c: ["&x", "*p", "int*", "nullptr"] },
  { n: 14, id: "14-dynamic-memory", t: "Introduction to dynamic memory", d: "Asking for memory while the program runs, and giving it back.", c: ["new", "delete", "new int[n]", "delete[]"] },
];
const road = document.getElementById("road");
for (const m of MODULES) {
  let prog = null;
  try { prog = JSON.parse(localStorage.getItem("course.progress." + m.id)); } catch {}
  const total = prog && prog.total;
  // `count` leaves out activities that no longer exist; progress saved before it existed only has `done`.
  const done = prog ? Math.min(prog.count ?? Object.keys(prog.done || {}).length, total || Infinity) : 0;
  const el = document.createElement(m.open ? "a" : "div");
  el.className = "mod " + (m.open ? "open" : "soon");
  if (m.open) el.href = `lessons/${m.id}.html`;
  const state = m.open
    ? (done ? `<div class="state go">${done === total ? "✓ Completed" : `${done} of ${total} activities`}<div class="pbar"><span style="width:${100 * done / (total || 1)}%"></span></div></div>` : `<div class="state go">Start →</div>`)
    : `<div class="state later">Coming soon</div>`;
  el.innerHTML = `<div class="badge">${m.n}</div><div><h3>${m.t}</h3><p>${m.d}</p><div class="chips">${m.c.map(x => `<span>${x.replace(/</g, "&lt;")}</span>`).join("")}</div></div>${state}`;
  road.appendChild(el);
}

$(".demo pre").innerHTML = highlight($(".demo pre").textContent);
if (!canRunCode()) $(".server-banner")?.classList.add("show");
