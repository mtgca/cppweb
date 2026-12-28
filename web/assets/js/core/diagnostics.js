/* Parses compiler output and explains common errors in plain language. */
import { esc } from "./dom.js";

/* ---------------------------------------------------------------------------
   Translating compiler errors into friendly language
   ------------------------------------------------------------------------- */
const q = "['‘’\"]";   // g++ uses ‘ ’ and clang uses ' '
const RULES = [
  [new RegExp(`expected ${q};${q}`), () =>
    `A <b>semicolon</b> <code>;</code> is missing. In C++ every statement ends with <code>;</code>, like the period at the end of a sentence. Check the end of this line (or the previous one).`],
  [new RegExp(`use of undeclared identifier ${q}(\\w+)${q}|${q}(\\w+)${q} was not declared in this scope`), m => {
    const n = m[1] || m[2];
    if (["cout", "cin", "endl", "string"].includes(n))
      return `The compiler doesn't know <code>${n}</code>. Did you forget <code>#include &lt;iostream&gt;</code> (or <code>&lt;string&gt;</code>) or the line <code>using namespace std;</code>?`;
    const letters = s => [...s.toLowerCase()].sort().join("");
    const sug = m.input.match(/did you mean ['‘](\w+)['’]|suggested alternative: ['‘](\w+)['’]/);
    const hint = sug && (sug[1] || sug[2]);   // the compiler's own suggestion wins over ours
    const words = ["cout", "cin", "endl", "main", "return"];
    const known = hint ? words.find(k => k === hint) : words.find(k => letters(k) === letters(n)) || (/^end[1i]$/i.test(n) ? "endl" : null);
    if (known) return `The compiler doesn't know <code>${n}</code>. Did you mean <code>${known}</code>? Check the spelling, and remember that C++ is <b>case-sensitive</b>.`;
    if (hint) return `You use the name <code>${n}</code>, but no variable has that name. Did you mean <code>${hint}</code>? Remember that C++ is <b>case-sensitive</b>.`;
    return `You use the name <code>${n}</code>, but the compiler doesn't know what it is. Did you <b>declare</b> the variable before using it? Is it spelled correctly? Remember that <code>Age</code> and <code>age</code> are <b>different</b> names.`;
  }],
  [new RegExp(`redefinition of ${q}(\\w+)${q}|redeclaration of ${q}.*?(\\w+)${q}|conflicting declaration .*?(\\w+)${q}`), m => {
    const n = m[1] || m[2] || m[3];
    return `A variable named <code>${n}</code> already exists. A variable is declared (with its type) <b>only once</b>. To change its value, write just <code>${n} = ...;</code>, without the type in front.`;
  }],
  [/missing terminating .{1,3} ?character/, () =>
    `Some text has quotes that were never closed. Text starts and ends with quotes: <code>"Hello"</code>.`],
  [new RegExp(`expected ${q}\\}${q}|expected ${q}\\}${q} at end of input`), () =>
    `A closing <b>brace</b> <code>}</code> is missing. Every <code>{</code> needs its <code>}</code>.`],
  [/extraneous closing brace|expected declaration before ['‘]\}/, () =>
    `There is an extra <code>}</code>: more braces close than open.`],
  [/cannot initialize a variable of type '(\w+)' with an lvalue of type 'const char|invalid conversion from ['‘]const char\*['’] to ['‘](\w+)|cannot convert ['‘]const char|assigning to '(\w+)' from incompatible type 'const char/, m => {
    const t = m[1] || m[2] || m[3] || "that type";
    return `You are trying to store <b>text</b> (in double quotes) in a variable of type <code>${t}</code>. Each box only accepts values of its type. If you meant a character, use single quotes: <code>'A'</code>.`;
  }],
  [/variable '(\w+)' is uninitialized when used|['‘](\w+)['’] is used uninitialized|['‘](\w+)['’] may be used uninitialized/, m => {
    const n = m[1] || m[2] || m[3];
    return `You use <code>${n}</code> before giving it a value. That is an error: the result is <b>unpredictable</b>, even if it looks right today. Give it a value on the line where you create it, for example <code>= 0</code> if it is a number.`;
  }],
  [/unused variable ['‘](\w+)['’]/, m =>
    `You declared <code>${m[1]}</code> but never use it. It's not an error, just a warning: did you forget to use it?`],
  [/cannot assign to variable '(\w+)' with const-qualified type|assignment of read-only variable ['‘](\w+)['’]/, m => {
    const n = m[1] || m[2];
    return `<code>${n}</code> is a <b>constant</b> (<code>const</code>): its value was fixed when it was declared and cannot be changed.`;
  }],
  [/default initialization of an object of const type|uninitialized ['‘]?const ['‘]?(\w+)/, () =>
    `A constant (<code>const</code>) must get its value on the same line where it is declared.`],
  [/non-constant-expression cannot be narrowed|narrowing conversion|constant expression evaluates to .* which cannot be narrowed|type '(\w+)' cannot be narrowed/, () =>
    `With braces <code>{ }</code>, C++ won't let you store a value that would lose information (for example, <code>3.7</code> in an <code>int</code>). It's a useful safety net!`],
  [/implicit conversion from '(\w+)' to '(\w+)' changes value from (\S+) to (\S+)/, m =>
    `You store <code>${m[3]}</code> (a <code>${m[1]}</code>) in an <code>${m[2]}</code>, and the value changes to <code>${m[4]}</code>. Information is lost.`],
  [/overflow in expression|integer overflow/, () =>
    `The result of this calculation doesn't fit in its type: it <b>overflows</b>. That is an error, and the result is <b>unpredictable</b>.`],
  [/overflow in conversion|implicit conversion from '[\w ]+' to '[\w ]+' changes value/, () =>
    `The variable's type <b>can't hold this exact value</b>, so a different number gets stored.`],
  [/invalid operands to binary expression \('(?:int|double)' and '(?:int|double)'\)|invalid operands of types ['‘](?:int|double)['’] and ['‘](?:int|double)['’] to binary ['‘]operator[%^]['’]/, () =>
    `This operator doesn't work with a <code>double</code>. The remainder <code>%</code> is only for <b>whole numbers</b>, and <code>^</code> is not a power: use <code>pow</code>.`],
  [/division by zero is undefined|remainder by zero is undefined|division by zero/, () =>
    `Here the number after <code>/</code> or <code>%</code> is <b>zero</b>. With whole numbers that is an error, and the result is <b>unpredictable</b>.`],
  [/invalid digit|invalid suffix .* on (integer|floating) constant|unable to find numeric literal operator/, () =>
    `There's a number stuck to letters. If it's a variable name, remember that names <b>cannot start with a digit</b>.`],
  [/expected unqualified-id|expected primary-expression|expected identifier/, () =>
    `The compiler expected a <b>name</b> or a value here. Did you use a reserved word (like <code>int</code>) as a name, or is there an extra symbol?`],
  [/expected expression/, () => `Something is missing: the compiler expected a <b>value</b> or an expression at this point.`],
  [/['‘]main['’] must return ['‘]int['’]/, () => `<code>main</code> is always declared as <code>int main()</code>.`],
];

function parseDiagnostics(text) {
  const out = [], re = /^main\.cpp:(\d+):(\d+):\s+(fatal error|error|warning):\s+(.*)$/gm;
  let m;
  while ((m = re.exec(text || ""))) out.push({ line: +m[1], col: +m[2], msg: m[4],
    // clang only warns about an unclosed quote and then reports a vague error; the quote is the real cause
    kind: m[3].includes("error") || /^missing terminating/.test(m[4]) ? "error" : "warning" });
  return out;
}
function friendly(d) {
  for (const [re, fn] of RULES) { const m = d.msg.match(re); if (m) return fn(m); }
  return null;
}
function diagHTML(diags, raw, kind) {
  const list = diags.filter(d => d.kind === kind);
  const shown = [], seen = new Set();
  for (const d of list) {
    const k = d.line + d.msg;
    if (seen.has(k)) continue;
    seen.add(k); shown.push(d);
    if (shown.length >= 3) break;
  }
  let html = "";
  if (kind === "error") {
    html += `<p><b>The program did not compile.</b> ${list.length > 1 ? `The compiler found ${list.length} errors. Fix the first one: the others often disappear on their own.` : "The compiler found an error:"}</p>`;
  } else {
    html += `<p><b>The program compiled, but the compiler warns you:</b></p>`;
  }
  for (const d of shown) {
    html += `<p>📍 <b>Line ${d.line}:</b> ${friendly(d) || `<code>${esc(d.msg)}</code>`}</p>`;
  }
  html += `<details><summary>Show the original compiler message</summary><pre>${esc(raw.trim())}</pre></details>`;
  return html;
}

export { parseDiagnostics, friendly, diagHTML };
