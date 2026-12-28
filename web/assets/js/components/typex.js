/* Type explorer (.typex): how a value is stored as bytes and bits. */
import { $, $$, esc, h } from "../core/dom.js";
import { Progress } from "../core/progress.js";
import { parseLiteral } from "../core/literals.js";
import { BASE_ADDR } from "../core/memory.js";

/* ---------------------------------------------------------------------------
   Type explorer: how each value is stored in bytes and bits
   ------------------------------------------------------------------------- */
const TYPEX = {
  bool:   { size: 1, def: "true", name: "ready", range: "true or false", presets: ["true", "false", "0", "7"] },
  char:   { size: 1, def: "'A'",  name: "letter", range: "one character (code −128 … 127)", presets: ["'A'", "'a'", "'7'", "' '", "66", "'é'", '"A"'] },
  int:    { size: 4, def: "18",   name: "age", range: "−2,147,483,648 … 2,147,483,647", presets: ["18", "-1", "255", "2147483647", "2147483648", "3.99"] },
  double: { size: 8, def: "3.14", name: "price", range: "±1.8 × 10³⁰⁸ (≈15 digits)", presets: ["3.14", "0.1", "-2.5", "1e100", "7"] },
};

function storeAs(type, txt) {
  const L = parseLiteral(txt);
  const dv = new DataView(new ArrayBuffer(8));
  const res = (shown, level = "", note = "") => ({ shown, level, note, bytes: [...new Uint8Array(dv.buffer, 0, TYPEX[type].size)] });
  const bad = note => ({ level: "bad", note, bytes: null, shown: "—" });
  if (L.kind === "empty") return bad("Type a value.");
  if (L.kind === "invalid") return bad(`<b>Doesn't compile:</b> <code>${esc(txt)}</code> is not a value C++ understands.`);
  if (L.kind === "multichar") return bad(`A <code>char</code> holds <b>a single</b> character. For words, use <code>string</code> (with double quotes).`);

  if (type === "int") {
    if (L.kind === "string") return bad(`<b>Doesn't compile:</b> text can't be stored in an <code>int</code>.`);
    let v, note = "", lvl = "";
    if (L.kind === "int") v = L.big;
    if (L.kind === "double") {
      if (!Number.isFinite(L.num) || Math.abs(L.num) >= 2 ** 31) return bad(`${esc(txt)} is too big for an <code>int</code>: the result is unpredictable (undefined behavior).`);
      v = BigInt(Math.trunc(L.num)); note = `<code>int</code> can't hold decimals: the decimal part is dropped (not rounded!). ${esc(txt)} → ${v}.`; lvl = "warn";
    }
    if (L.kind === "char") { v = BigInt(L.code); note = `The character ${esc(txt)} is stored as its code: ${v}.`; }
    if (L.kind === "bool") { v = L.val ? 1n : 0n; note = `<code>true</code> is stored as 1 and <code>false</code> as 0.`; }
    // Which number would be stored depends on the compiler (C++17), so there is no value to show
    if (BigInt.asIntN(32, v) !== v) return bad(`${v} <b>doesn't fit</b> in an <code>int</code> of 4 bytes. A different number would be stored, and which one depends on the compiler.`);
    dv.setInt32(0, Number(v));
    if (!note && v < 0n) note = `Negative numbers are stored in <b>two's complement</b>: that's why −1 is all ones.`;
    return res(String(v), lvl, note);
  }
  if (type === "double") {
    if (L.kind === "string") return bad(`<b>Doesn't compile:</b> text can't be stored in a <code>double</code>.`);
    const v = L.kind === "char" ? L.code : L.kind === "bool" ? +L.val : L.num;
    dv.setFloat64(0, v);
    // 17 significant digits reveal the actual binary value that was stored
    const p17 = Number.isFinite(v) ? v.toPrecision(17) : String(v);
    const shown17 = p17.includes("e") ? String(v) : p17.replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
    if (shown17 !== String(v)) {
      return res(`${v} (really ${shown17})`, "warn",
        `Surprise! ${v} can't be represented <b>exactly</b> in binary. What's really stored is <b>${shown17}</b>. That's why, with decimals, <code>0.1 + 0.2</code> sometimes isn't exactly <code>0.3</code>.`);
    }
    return res(String(v), "", "A <code>double</code> stores a sign, an exponent and a mantissa (scientific notation in binary).");
  }
  if (type === "char") {
    if (L.kind === "string") return bad(`With <b>double</b> quotes it's text (a <code>string</code>), not a <code>char</code>. Use <b>single</b> quotes: <code>'A'</code>.`);
    let code, note = "";
    if (L.kind === "char") {
      if (L.code > 127) return bad(`<code>${esc(L.text)}</code> doesn't fit in a <code>char</code>: in the encoding the computer uses (UTF-8) it takes more than 1 byte. <code>char</code> works well with unaccented letters, digits and basic symbols.`);
      code = L.code; note = `Inside, a <code>char</code> is a number: the ASCII code of ${esc(txt)} is <b>${code}</b>.`;
      if (txt.trim() === "'7'") note += ` Careful! The character <code>'7'</code> is not the number 7.`;
    } else if (L.kind === "int" || L.kind === "double") {
      code = Number(BigInt.asIntN(8, BigInt(Math.trunc(L.num))));
      note = `The number ${esc(txt)} is read as an ASCII code` + (code >= 32 && code < 127 ? `: it's the character <b>'${String.fromCharCode(code)}'</b>.` : ` (not a visible character).`);
    } else { code = +L.val; note = `<code>true</code> is stored as code 1.`; }
    dv.setInt8(0, code);
    const shown = code >= 32 && code < 127 ? `'${String.fromCharCode(code)}'  (code ${code})` : `code ${code}`;
    return res(shown, "", note);
  }
  if (type === "bool") {
    if (L.kind === "string") return bad(`Don't do this: text converted to <code>bool</code> is always <code>true</code>, which is almost never what you mean.`);
    let b, note;
    if (L.kind === "bool") { b = L.val; note = "Even though it only needs 1 bit, a <code>bool</code> takes a whole byte (the smallest cell in memory)."; }
    else { const n = L.kind === "char" ? L.code : L.num; b = n !== 0; note = `Any number other than 0 becomes <code>true</code>; 0 is <code>false</code>.`; }
    dv.setUint8(0, b ? 1 : 0);
    return res(b ? "true" : "false", "", note);
  }
}

function initTypeX(el) {
  const order = ["bool", "char", "int", "double"];
  let type = el.dataset.start || "int";
  el.innerHTML = `<div class="tx-tabs">${order.map(t => `<button data-t="${t}" style="--c: var(--t-${t})">${t}</button>`).join("")}</div>
    <div class="tx-row"><div class="stmt"><span class="tk-type tname"></span>&nbsp;<span class="vname"></span>&nbsp;=<input aria-label="Value"><span>;</span></div></div>
    <div class="tx-row presets"></div>
    <div class="tx-info"><div><b>Size</b><span class="sz"></span></div><div><b>Range</b><span class="rg"></span></div><div><b>Stored value</b><span class="sv"></span></div></div>
    <div class="tx-bytes"></div>
    <div class="tx-note"></div>`;
  const input = $("input", el);
  function draw() {
    const T = TYPEX[type];
    $$(".tx-tabs button", el).forEach(b => b.classList.toggle("on", b.dataset.t === type));
    $(".tname", el).textContent = type; $(".vname", el).textContent = T.name;
    $(".sz", el).textContent = `${T.size} byte${T.size > 1 ? "s" : ""} = ${T.size * 8} bits`;
    $(".rg", el).textContent = T.range;
    const r = storeAs(type, input.value);
    $(".sv", el).textContent = r.shown;
    const bytes = $(".tx-bytes", el); bytes.innerHTML = "";
    (r.bytes || Array(T.size).fill(null)).forEach((b, k) => {
      const bits = b === null ? "????????" : b.toString(2).padStart(8, "0");
      bytes.appendChild(h(`<div class="tx-byte" style="--c: var(--t-${type}); animation-delay:${k * 40}ms"><div class="bits">${[...bits].map(c => `<i class="${c === "1" ? "one" : ""}">${c}</i>`).join("")}</div><div class="baddr">byte @${BASE_ADDR + k}</div></div>`));
    });
    const note = $(".tx-note", el);
    note.className = "tx-note " + r.level; note.innerHTML = r.note || "&nbsp;";
  }
  function setType(t) {
    type = t; input.value = TYPEX[t].def;
    $(".presets", el).innerHTML = `<span style="font-size:14px;color:var(--muted)">Try:</span> ` + TYPEX[t].presets.map(p => `<button class="chip-btn">${esc(p)}</button>`).join(" ");
    $$(".presets button", el).forEach(b => b.onclick = () => { input.value = b.textContent; draw(); Progress.done(el.dataset.activity); });
    draw();
  }
  $$(".tx-tabs button", el).forEach(b => b.onclick = () => setType(b.dataset.t));
  input.addEventListener("input", draw);
  setType(type);
}

export { initTypeX };
