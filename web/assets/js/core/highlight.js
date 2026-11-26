/* C++ syntax highlighter (regex based, returns HTML). */
import { esc } from "./dom.js";

/* ---------------------------------------------------------------------------
   Syntax highlighting
   ------------------------------------------------------------------------- */
const KEYWORDS = new Set(("alignas alignof and asm auto break case catch class const constexpr consteval constinit const_cast continue " +
  "co_await co_return co_yield decltype default delete do dynamic_cast else enum explicit export extern false for friend goto if " +
  "inline mutable namespace new noexcept not nullptr operator or private protected public register reinterpret_cast requires return " +
  "sizeof static static_assert static_cast struct switch template this throw true try typedef typeid typename union using virtual " +
  "volatile while concept override final").split(" "));
const TYPES = new Set(("bool char char8_t char16_t char32_t double float int long short signed unsigned void wchar_t size_t " +
  "string vector map set unordered_map unordered_set pair tuple array deque list queue stack priority_queue optional " +
  "std cout cin cerr endl ostream istream stringstream ifstream ofstream unique_ptr shared_ptr").split(" "));
const TOKEN_RE = /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(^[ \t]*#[^\n]*)|(\b\d[\d.']*(?:[eE][+-]?\d+)?[uUlLfF]*\b|\b0[xX][\da-fA-F']+\b)|([A-Za-z_]\w*)/gm;

function highlight(src) {
  let out = "", last = 0, m;
  TOKEN_RE.lastIndex = 0;
  while ((m = TOKEN_RE.exec(src))) {
    out += esc(src.slice(last, m.index));
    const t = esc(m[0]);
    if (m[1]) out += `<span class="tk-com">${t}</span>`;
    else if (m[2]) out += `<span class="tk-str">${t}</span>`;
    else if (m[3]) out += `<span class="tk-pre">${t}</span>`;
    else if (m[4]) out += `<span class="tk-num">${t}</span>`;
    else if (KEYWORDS.has(m[5])) out += `<span class="tk-kw">${t}</span>`;
    else if (TYPES.has(m[5])) out += `<span class="tk-type">${t}</span>`;
    else out += t;
    last = TOKEN_RE.lastIndex;
  }
  return out + esc(src.slice(last));
}

export { highlight };
