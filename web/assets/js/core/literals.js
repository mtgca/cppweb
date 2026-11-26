/* Parses C++ literals and evaluates simple int/double expressions (used by the labs). */
import { esc } from "./dom.js";

/* ---------------------------------------------------------------------------
   Literals and expressions (for the box and type labs)
   ------------------------------------------------------------------------- */
const ESCAPES = { n: 10, t: 9, "0": 0, "\\": 92, "'": 39, '"': 34 };
function parseLiteral(txt) {
  const t = txt.trim();
  if (/^[+-]?\d+$/.test(t)) return { kind: "int", big: BigInt(t), num: Number(t) };
  if (/^[+-]?(\d+\.\d*|\.\d+|\d+)([eE][+-]?\d+)?$/.test(t)) return { kind: "double", num: parseFloat(t) };
  const m = t.match(/^'(\\.|[^\\'])'$/u);
  if (m) {
    const c = m[1].length === 2 && m[1][0] === "\\" ? ESCAPES[m[1][1]] ?? m[1].codePointAt(1) : m[1].codePointAt(0);
    return { kind: "char", code: c, text: m[1] };
  }
  if (/^'.{2,}'$/u.test(t)) return { kind: "multichar" };
  if (t === "true" || t === "false") return { kind: "bool", val: t === "true" };
  if (/^".*"$/.test(t)) return { kind: "string" };
  if (t === "") return { kind: "empty" };
  return { kind: "invalid" };
}

/** Evaluates simple expressions with C++ semantics (int/double). */
function evalExpr(src, env) {
  const toks = src.match(/\d+\.\d*(?:[eE][+-]?\d+)?|\.\d+|\d+|'(?:\\.|[^'])'|"[^"]*"?|[A-Za-z_]\w*|[-+*/%()]|\S/g) || [];
  let i = 0;
  const fail = m => { throw new Error(m); };
  function primary() {
    const t = toks[i++];
    if (t === undefined) fail("A value is missing at the end.");
    if (t === "(") { const v = sum(); if (toks[i++] !== ")") fail("A closing parenthesis <code>)</code> is missing."); return v; }
    if (t === "-") { const v = primary(); return { ...v, v: -v.v }; }
    if (t === "+") return primary();
    if (/^\d+$/.test(t)) return { t: "int", v: Number(t) };
    if (/^[\d.]/.test(t)) return { t: "double", v: parseFloat(t) };
    if (t[0] === "'") { const L = parseLiteral(t); if (L.kind !== "char") fail("A <code>char</code> holds a single character in single quotes."); return { t: "int", v: L.code, ch: t }; }
    if (t[0] === '"') fail(`<b>This doesn't compile.</b> <code>${esc(t)}</code> is text (a <code>string</code>) and the box has type <code>int</code>: it only accepts whole numbers.`);
    if (t === "true" || t === "false") return { t: "int", v: t === "true" ? 1 : 0, bool: true };
    if (/^[A-Za-z_]/.test(t)) { if (t in env) return { t: "int", v: env[t], usesVar: true }; fail(`<b>This doesn't compile.</b> <code>${esc(t)}</code> is not declared: the compiler doesn't know what it is.`); }
    fail(`The symbol <code>${esc(t)}</code> makes no sense here.`);
  }
  function bin(a, op, b) {
    const t = a.t === "double" || b.t === "double" ? "double" : "int";
    let v;
    if (op === "+") v = a.v + b.v; else if (op === "-") v = a.v - b.v; else if (op === "*") v = a.v * b.v;
    else if (op === "/") { if (b.v === 0 && t === "int") fail("<b>Division by zero.</b> With integers, the program crashes when it runs."); v = t === "int" ? Math.trunc(a.v / b.v) : a.v / b.v; }
    else { if (t === "double") fail("<b>This doesn't compile.</b> The <code>%</code> (remainder) operator only works with integers."); if (b.v === 0) fail("<b>Remainder by zero.</b> The program crashes."); v = a.v % b.v; }
    return { t, v, usesVar: a.usesVar || b.usesVar, op: true };
  }
  function prod() { let a = primary(); while (["*", "/", "%"].includes(toks[i])) { const op = toks[i++]; a = bin(a, op, primary()); } return a; }
  function sum() { let a = prod(); while (["+", "-"].includes(toks[i])) { const op = toks[i++]; a = bin(a, op, prod()); } return a; }
  if (!toks.length) fail("Write a value to the right of the <code>=</code>.");
  const r = sum();
  if (i < toks.length) fail(`There's something extra: <code>${esc(toks.slice(i).join(" "))}</code>.`);
  return r;
}

export { parseLiteral, evalExpr };
