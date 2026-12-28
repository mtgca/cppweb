/* Assignment lab (.boxlab): a labeled box whose value gets replaced. */
import { $, $$, esc, h } from "../core/dom.js";
import { Progress } from "../core/progress.js";
import { evalExpr } from "../core/literals.js";

/* ---------------------------------------------------------------------------
   Lab: the box (assignment)
   ------------------------------------------------------------------------- */
function initBoxLab(el) {
  const name = el.dataset.name || "age";
  let value = Number(el.dataset.init || 18);
  const presets = JSON.parse(el.dataset.presets || "[]");
  const hist = [value];
  el.innerHTML = `<div class="stage">
      <div class="crate"><div class="back"></div><div class="front"></div><div class="label">${esc(name)}</div><span class="typetag ty int">int</span></div>
    </div>
    <div class="ctrl">
      <div class="stmt"><span>${esc(name)} =</span><input value="${esc(presets[0] || "25")}" aria-label="Value to store"><span>;</span></div>
      <div class="presets">${presets.map(p => `<button>${esc(p)}</button>`).join("")}</div>
      <button class="btn">▶ Run this line</button>
      <div class="say">The box <code>${esc(name)}</code> now holds the value <b>${value}</b>. Type another value or an expression and run the line.</div>
      <div class="hist"></div>
    </div>`;
  const stage = $(".stage", el), input = $("input", el), say = $(".say", el), histEl = $(".hist", el);
  const crate = $(".crate", el);
  let token = null;

  function place(v, animate) {
    const t = h(`<div class="token ${String(v).length > 7 ? "long" : ""}">${esc(v)}</div>`);
    const rest = (crate.offsetTop - 40) + "px";   // pokes almost fully out of the top of the box
    t.style.top = animate ? "-70px" : rest;
    stage.appendChild(t);
    if (animate) requestAnimationFrame(() => requestAnimationFrame(() => { t.style.top = rest; }));
    return t;
  }
  function toss(t) {
    if (!t) return;
    t.style.transition = "transform .7s ease-in, opacity .7s ease-in, top .7s ease-in";
    t.style.transform = "translateX(140px) rotate(35deg)";
    t.style.top = "-40px";
    t.style.opacity = "0";
    setTimeout(() => t.remove(), 750);
  }
  token = place(value, false);
  const renderHist = () => { histEl.textContent = `History of ${name}: ` + hist.join(" → "); };
  renderHist();

  function reject(why) {
    say.className = "say bad";
    say.innerHTML = `❌ ${why} The box doesn't change.`;
    crate.animate([{ transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "none" }], { duration: 300 });
  }

  function exec() {
    const src = input.value;
    let r;
    try { r = evalExpr(src, { [name]: value }); }
    catch (e) { reject(e.message); return; }
    const old = value;
    const v = r.t === "double" ? Math.trunc(r.v) : r.v;
    if (v > 2147483647 || v < -2147483648) {   // overflow is undefined in C++, so there is no value to show
      reject(`<b>${v}</b> doesn't fit in an <code>int</code> (the largest is 2147483647). In a real program the result would be <b>unpredictable</b>.`);
      return;
    }
    let note = "", cls = "say";
    if (r.usesVar) note += `First the right-hand side is computed using the <b>current</b> value of <code>${name}</code>: <code>${esc(src.replaceAll(name, old))}</code> = <b>${r.t === "double" ? r.v : v}</b>. Then the result is stored. `;
    if (r.t === "double" && r.v !== v) { note += `⚠️ <code>${name}</code> is an <code>int</code>: it can't hold decimals. The decimal part is <b>dropped</b> (not rounded): ${r.v} → <b>${v}</b>. `; cls = "say warn"; }
    if (r.ch && !r.op) note += `A <code>char</code> like <code>${esc(r.ch)}</code> is really a number (its ASCII code): <b>${v}</b> is stored. `;
    if (r.bool && !r.op) note += `<code>${esc(src.trim())}</code> is converted to a number: <code>true</code> is 1 and <code>false</code> is 0. `;
    value = v; hist.push(v); if (hist.length > 8) hist.splice(1, 1);
    say.className = cls;
    say.innerHTML = note + `The box now holds <b>${v}</b>; the previous value (<b>${old}</b>) is lost forever.`;
    toss(token); token = place(v, true);
    renderHist();
    Progress.done(el.dataset.activity);
  }
  $(".btn", el).onclick = exec;
  input.addEventListener("keydown", e => { if (e.key === "Enter") exec(); });
  $$(".presets button", el).forEach(b => b.onclick = () => { input.value = b.textContent; exec(); });
}

export { initBoxLab };
