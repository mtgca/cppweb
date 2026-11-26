/* Course home page: renders the syllabus with each lesson's progress. */
import { $ } from "./core/dom.js";
import { highlight } from "./core/highlight.js";
import { serverAvailable } from "./core/api.js";

// To publish a lesson: create web/lessons/<id>.html and set `open: true` here.
const MODULES = [
  { n: 0, id: "00-first-program", t: "Your first program", d: "What programming is, what a compiler does, and how to write, compile and run a program.", c: ["main", "cout", "#include", "compile"] },
  { n: 1, id: "01-variables", t: "Variables and data types", d: "How the computer stores data: memory, declaration, assignment and reading input with cin.", c: ["int", "double", "char", "bool", "const", "cin"], open: true },
  { n: 2, id: "02-operators", t: "Operators and expressions", d: "Arithmetic, integer division, remainder, precedence, increments and type conversions.", c: ["+ - * /", "%", "++", "static_cast"] },
  { n: 3, id: "03-input-output", t: "Formatted input and output", d: "Reading different kinds of data and presenting results neatly, with decimals.", c: ["cin", "getline", "setw", "setprecision"] },
  { n: 4, id: "04-decisions", t: "Decisions", d: "Making the program choose which path to follow based on a condition.", c: ["if", "else", "&& || !", "switch"] },
  { n: 5, id: "05-loops", t: "Loops (repetition)", d: "Repeating instructions: counters, accumulators, input validation and nested loops.", c: ["while", "do-while", "for", "break"] },
  { n: 6, id: "06-functions", t: "Functions", d: "Splitting a problem into parts: parameters, return values, scope and pass by reference.", c: ["void", "return", "parameters", "&"] },
  { n: 7, id: "07-arrays", t: "Arrays", d: "Storing many values of the same type: traversal, searching, sorting and matrices.", c: ["int a[10]", "indices", "for", "a[i][j]"] },
  { n: 8, id: "08-strings", t: "Character strings", d: "Working with text: char arrays and the string class.", c: ["char[]", "'\\0'", "string", "length"] },
  { n: 9, id: "09-pointers", t: "Introduction to pointers", d: "Memory addresses, the & operator, dereferencing with *, and pointers with arrays.", c: ["&x", "*p", "int*", "nullptr"] },
];
const road = document.getElementById("road");
for (const m of MODULES) {
  let prog = null;
  try { prog = JSON.parse(localStorage.getItem("course.progress." + m.id)); } catch {}
  const done = prog ? Object.keys(prog.done || {}).length : 0, total = prog && prog.total;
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
serverAvailable().then(ok => { if (!ok) $(".server-banner")?.classList.add("show"); });
