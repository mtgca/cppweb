/* Lightweight code editor: textarea + highlighted overlay that grows with its content. */
import { $, $$, h } from "./dom.js";
import { highlight } from "./highlight.js";

/* ---------------------------------------------------------------------------
   Editor (textarea + highlighted overlay, grows with its content)
   ------------------------------------------------------------------------- */
const PAIRS = { "(": ")", "[": "]", "{": "}", '"': '"', "'": "'" };

function makeEditor(host, src, { onChange, onRun } = {}) {
  host.appendChild(h(`<div class="ed"><div class="ed-gutter" aria-hidden="true"></div><div class="ed-scroll"><div class="ed-grid">
    <pre aria-hidden="true"></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="Editable C++ code"></textarea>
  </div></div></div>`));
  const ta = $("textarea", host), pre = $("pre", host), gutter = $(".ed-gutter", host), grid = $(".ed-grid", host);
  let marks = new Set();
  ta.value = src;

  function refresh(fromInput) {
    const v = ta.value;
    pre.innerHTML = highlight(v) + (v.endsWith("\n") ? " " : "");
    const n = v.split("\n").length - (v.endsWith("\n") ? 1 : 0) || 1;
    const g = [];
    for (let i = 1; i <= n; i++) g.push(marks.has(i) ? `<span class="err">${i}</span>` : i);
    gutter.innerHTML = g.join("\n");
    $$(".ed-mark", grid).forEach(m => m.remove());
    for (const l of marks) grid.appendChild(h(`<div class="ed-mark" style="top: calc(12px + ${(l - 1) * 1.6}em)"></div>`));
    if (fromInput && onChange) onChange(v);
  }
  function insert(text) {
    if (!document.execCommand("insertText", false, text)) {
      ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, "end");
      refresh(true);
    }
  }
  ta.addEventListener("input", () => { marks.clear(); refresh(true); });
  ta.addEventListener("keydown", e => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); onRun && onRun(); return; }
    const s = ta.selectionStart, eSel = ta.selectionEnd, v = ta.value;
    if (e.key === "Escape") { ta.blur(); return; }
    if (e.key === "Tab") {
      e.preventDefault();
      const lineStart = v.lastIndexOf("\n", s - 1) + 1;
      if (s === eSel && !e.shiftKey) { insert("    "); return; }
      const block = v.slice(lineStart, eSel);
      const changed = e.shiftKey ? block.replace(/^ {1,4}/gm, "") : block.replace(/^/gm, "    ");
      ta.setSelectionRange(lineStart, eSel); insert(changed);
      ta.setSelectionRange(lineStart, lineStart + changed.length);
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      const lineStart = v.lastIndexOf("\n", s - 1) + 1;
      const indent = v.slice(lineStart, s).match(/^[ \t]*/)[0];
      if (v[s - 1] === "{" && v[s] === "}") {
        insert("\n" + indent + "    \n" + indent);
        ta.selectionStart = ta.selectionEnd = s + 1 + indent.length + 4;
      } else insert("\n" + indent + (v[s - 1] === "{" ? "    " : ""));
      return;
    }
    if (e.key === "}" && s === eSel) {
      const lineStart = v.lastIndexOf("\n", s - 1) + 1;
      if (/^ {4,}$/.test(v.slice(lineStart, s))) { e.preventDefault(); ta.setSelectionRange(s - 4, s); insert("}"); return; }
    }
    if (PAIRS[e.key] && s === eSel && !e.ctrlKey && !e.metaKey) {
      const next = v[s];
      if ((e.key === '"' || e.key === "'") && next === e.key) { e.preventDefault(); ta.selectionStart = ta.selectionEnd = s + 1; return; }
      if (!next || /[\s)\]};,]/.test(next)) {
        e.preventDefault(); insert(e.key + PAIRS[e.key]); ta.selectionStart = ta.selectionEnd = s + 1; return;
      }
    }
    if ([")", "]", "}"].includes(e.key) && v[s] === e.key && s === eSel) { e.preventDefault(); ta.selectionStart = ta.selectionEnd = s + 1; return; }
    if (e.key === "Backspace" && s === eSel && v[s] && PAIRS[v[s - 1]] === v[s]) { e.preventDefault(); ta.setSelectionRange(s - 1, s + 1); insert(""); }
  });
  refresh(false);
  return {
    get: () => ta.value,
    set: v => { ta.value = v; marks.clear(); refresh(true); },
    mark: lines => { marks = new Set(lines); refresh(false); },
  };
}

export { makeEditor };
