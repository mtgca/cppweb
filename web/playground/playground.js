/* Playground: a free-form C++ editor with stdin and compiler output. */
import { esc } from "../assets/js/core/dom.js";
import { highlight } from "../assets/js/core/highlight.js";
import { runCode, prepareCompiler, COMPILER_HELP } from "../assets/js/core/api.js";

const EXAMPLES = {
  "Hello world": `#include <iostream>

int main() {
    std::cout << "Hello, world!" << std::endl;
    return 0;
}
`,
  "Reading input (cin)": `#include <iostream>
#include <string>
using namespace std;

int main() {
    string name;
    int age;

    cout << "Name: ";
    cin >> name;
    cout << "Age: ";
    cin >> age;

    cout << "\\nHello " << name << ", you are " << age << " years old." << endl;
    return 0;
}
`,
  "Conditionals and loops": `#include <iostream>
using namespace std;

int main() {
    for (int i = 1; i <= 15; i++) {
        if (i % 15 == 0)      cout << "FizzBuzz";
        else if (i % 3 == 0)  cout << "Fizz";
        else if (i % 5 == 0)  cout << "Buzz";
        else                  cout << i;
        cout << '\\n';
    }
    return 0;
}
`,
  "Functions": `#include <iostream>
using namespace std;

long long factorial(int n) {
    if (n <= 1) return 1;
    return n * factorial(n - 1);
}

int main() {
    for (int i = 0; i <= 10; i++)
        cout << i << "! = " << factorial(i) << '\\n';
    return 0;
}
`,
  "Vectors and algorithms": `#include <iostream>
#include <vector>
#include <algorithm>
#include <numeric>
using namespace std;

int main() {
    vector<int> v = {5, 3, 9, 1, 7, 2};

    sort(v.begin(), v.end());
    int sum = accumulate(v.begin(), v.end(), 0);

    cout << "Sorted: ";
    for (int x : v) cout << x << ' ';
    cout << "\\nSum: " << sum << '\\n';
    cout << "Max: " << *max_element(v.begin(), v.end()) << '\\n';
    return 0;
}
`,
  "Pointers and references": `#include <iostream>
using namespace std;

void swapValues(int& a, int& b) {
    int tmp = a;
    a = b;
    b = tmp;
}

int main() {
    int x = 10, y = 20;
    int* p = &x;

    cout << "x = " << x << ", address = " << p << ", *p = " << *p << '\\n';
    swapValues(x, y);
    cout << "After swapping: x = " << x << ", y = " << y << '\\n';
    return 0;
}
`,
  "Classes": `#include <iostream>
#include <string>
using namespace std;

class Rectangle {
public:
    Rectangle(double width, double height) : width_(width), height_(height) {}

    double area() const { return width_ * height_; }
    double perimeter() const { return 2 * (width_ + height_); }

private:
    double width_, height_;
};

int main() {
    Rectangle r(3.0, 4.5);
    cout << "Area: " << r.area() << '\\n';
    cout << "Perimeter: " << r.perimeter() << '\\n';
    return 0;
}
`,
  "Maps (std::map)": `#include <iostream>
#include <map>
#include <string>
#include <sstream>
using namespace std;

int main() {
    string text = "the dog and the cat and the mouse";
    map<string, int> count;

    stringstream ss(text);
    string word;
    while (ss >> word) count[word]++;

    for (const auto& [w, n] : count)
        cout << w << ": " << n << '\\n';
    return 0;
}
`,
};

const $ = id => document.getElementById(id);
const code = $("code"), hl = $("highlight"), gutter = $("gutter");
const output = $("output"), statusEl = $("status"), runBtn = $("run");

function refresh() {
  hl.innerHTML = highlight(code.value) + "\n";
  const n = code.value.split("\n").length;
  let g = "";
  for (let i = 1; i <= n; i++) g += i + "\n";
  gutter.textContent = g;
  syncScroll();
  localStorage.setItem("cppweb.code", code.value);
}
function syncScroll() {
  hl.scrollTop = code.scrollTop; hl.scrollLeft = code.scrollLeft;
  gutter.scrollTop = code.scrollTop;
}
code.addEventListener("input", refresh);
code.addEventListener("scroll", syncScroll);

// ---------- Editor behavior ----------
function insert(text) {
  // execCommand keeps the undo history (Ctrl+Z)
  if (!document.execCommand("insertText", false, text)) {
    const s = code.selectionStart, e = code.selectionEnd;
    code.setRangeText(text, s, e, "end");
    refresh();
  }
}
const PAIRS = { "(": ")", "[": "]", "{": "}", '"': '"', "'": "'" };

code.addEventListener("keydown", e => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); run(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key === "s") { e.preventDefault(); download(); return; }

  const s = code.selectionStart, eSel = code.selectionEnd, v = code.value;

  if (e.key === "Tab") {
    e.preventDefault();
    const lineStart = v.lastIndexOf("\n", s - 1) + 1;
    if (s === eSel && !e.shiftKey) { insert("    "); return; }
    // Indent / unindent several lines
    const block = v.slice(lineStart, eSel);
    const changed = e.shiftKey
      ? block.replace(/^ {1,4}/gm, "")
      : block.replace(/^/gm, "    ");
    code.setSelectionRange(lineStart, eSel);
    insert(changed);
    code.setSelectionRange(lineStart, lineStart + changed.length);
    return;
  }

  if (e.key === "Enter") {
    e.preventDefault();
    const lineStart = v.lastIndexOf("\n", s - 1) + 1;
    const indent = v.slice(lineStart, s).match(/^[ \t]*/)[0];
    const before = v[s - 1], after = v[s];
    if (before === "{" && after === "}") {
      insert("\n" + indent + "    \n" + indent);
      code.selectionStart = code.selectionEnd = s + 1 + indent.length + 4;
    } else {
      insert("\n" + indent + (before === "{" ? "    " : ""));
    }
    return;
  }

  if (e.key === "}" && s === eSel) {
    // Remove one indentation level if the line only has spaces
    const lineStart = v.lastIndexOf("\n", s - 1) + 1;
    const lineBefore = v.slice(lineStart, s);
    if (/^ {4,}$/.test(lineBefore)) {
      e.preventDefault();
      code.setSelectionRange(s - 4, s);
      insert("}");
      return;
    }
  }

  if (PAIRS[e.key] && s === eSel && !e.ctrlKey && !e.metaKey) {
    const next = v[s];
    if ((e.key === '"' || e.key === "'") && next === e.key) {
      e.preventDefault(); code.selectionStart = code.selectionEnd = s + 1; return;
    }
    if (!next || /[\s)\]};,]/.test(next)) {
      e.preventDefault();
      insert(e.key + PAIRS[e.key]);
      code.selectionStart = code.selectionEnd = s + 1;
      return;
    }
  }
  if ([")", "]", "}"].includes(e.key) && v[s] === e.key && s === eSel) {
    e.preventDefault(); code.selectionStart = code.selectionEnd = s + 1; return;
  }
  if (e.key === "Backspace" && s === eSel && PAIRS[v[s - 1]] === v[s] && v[s]) {
    e.preventDefault();
    code.setSelectionRange(s - 1, s + 1);
    insert("");
  }
});

// ---------- Run ----------
function colorizeCompiler(text) {
  return text.split("\n").map(line => {
    const l = esc(line);
    if (/\berror\b/i.test(line)) return `<span class="o-err">${l}</span>`;
    if (/\bwarning\b/i.test(line)) return `<span class="o-warn">${l}</span>`;
    return l;
  }).join("\n");
}

async function run() {
  runBtn.disabled = true;
  statusEl.className = "status"; statusEl.textContent = "Compiling…";
  output.innerHTML = '<span class="o-info">Compiling…</span>';
  const t0 = performance.now();
  try {
    const r = await runCode(code.value, $("stdin").value, {
      std: $("std").value,
      onStatus: s => { statusEl.textContent = s; output.innerHTML = `<span class="o-info">${esc(s)}</span>`; },
    });
    const ms = Math.round(performance.now() - t0);

    let html = "";
    if (r.stage === "compile") {
      html = '<span class="o-err">✖ Compile error</span>\n\n' + colorizeCompiler(r.compile_output);
      statusEl.className = "status bad"; statusEl.textContent = "Compile error";
    } else {
      if (r.compile_output.trim())
        html += colorizeCompiler(r.compile_output) + '\n<span class="o-info">────────────</span>\n';
      html += esc(r.stdout);
      if (r.stderr) html += `<span class="o-err">${esc(r.stderr)}</span>`;
      if (r.timeout) {
        html += `\n<span class="o-err">⏱ Time limit exceeded (infinite loop? missing input in stdin?)</span>`;
        statusEl.className = "status bad"; statusEl.textContent = "Timed out";
      } else {
        const ok = r.exit_code === 0;
        html += `\n<span class="o-info">— The program exited with code ${r.exit_code} (${ms} ms) —</span>`;
        statusEl.className = "status " + (ok ? "ok" : "bad");
        statusEl.textContent = ok ? "✔ OK" : (r.exit_code < 0 ? "Crashed" : `Code ${r.exit_code}`);
      }
    }
    output.innerHTML = html;
  } catch (err) {
    output.innerHTML = `<div class="o-err">${COMPILER_HELP}</div><span class="o-info">${esc(String(err.message || err))}</span>`;
    statusEl.className = "status bad"; statusEl.textContent = "No compiler";
  } finally {
    runBtn.disabled = false;
  }
}
runBtn.addEventListener("click", run);
document.addEventListener("keydown", e => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && e.target !== code) { e.preventDefault(); run(); }
});

// ---------- Examples, files, font size ----------
const exSel = $("examples");
for (const name of Object.keys(EXAMPLES)) {
  const o = document.createElement("option"); o.value = name; o.textContent = name; exSel.appendChild(o);
}
exSel.addEventListener("change", () => {
  if (!exSel.value) return;
  if (code.value.trim() && code.value !== Object.values(EXAMPLES).find(x => x === code.value) &&
      !confirm("Replace the current code with the example?")) { exSel.value = ""; return; }
  code.value = EXAMPLES[exSel.value]; exSel.value = ""; refresh(); code.focus();
});

function download() {
  const blob = new Blob([code.value], { type: "text/x-c++src" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "main.cpp"; a.click();
  URL.revokeObjectURL(a.href);
}
$("save").addEventListener("click", download);
$("open").addEventListener("click", () => $("file").click());
$("file").addEventListener("change", async e => {
  const f = e.target.files[0]; if (!f) return;
  code.value = await f.text(); refresh(); e.target.value = "";
});

let fs = parseInt(localStorage.getItem("cppweb.fs") || "15", 10);
function setFs(v) { fs = Math.max(10, Math.min(32, v)); document.documentElement.style.setProperty("--fs", fs + "px"); localStorage.setItem("cppweb.fs", fs); }
$("bigger").addEventListener("click", () => setFs(fs + 1));
$("smaller").addEventListener("click", () => setFs(fs - 1));
setFs(fs);

$("std").value = localStorage.getItem("cppweb.std") || "c++17";
$("std").addEventListener("change", () => localStorage.setItem("cppweb.std", $("std").value));

fetch("../vendor/versions.json").then(r => r.json())
  .then(v => { $("compiler").textContent = `clang ${v.clang.split("@").pop().split("-")[0]} · runs in your browser`; }).catch(() => {});
(window.requestIdleCallback || setTimeout)(prepareCompiler);

code.value = localStorage.getItem("cppweb.code") || EXAMPLES["Hello world"];
refresh();
code.focus();
