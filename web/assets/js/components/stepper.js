/* Step-by-step visualizer (.stepper): code, variable boxes, RAM strip and console.
   "ram": false hides the RAM strip and "vars": false the variable boxes (programs without variables). */
import { $, $$, esc, h, dedent } from "../core/dom.js";
import { highlight } from "../core/highlight.js";
import { Progress } from "../core/progress.js";
import { SIZES, BASE_ADDR } from "../core/memory.js";

/* ---------------------------------------------------------------------------
   Step-by-step visualizer
   ------------------------------------------------------------------------- */

function initStepper(el) {
  const code = dedent($('script[type="text/x-c++"]', el).textContent).replace(/\n$/, "").split("\n");
  const data = JSON.parse($('script[type="application/json"]', el).textContent);
  const steps = data.steps;
  const showRam = data.ram !== false;

  // Rebuild the memory state at every step
  const states = [];
  let vars = [], outText = "", addr = BASE_ADDR;
  for (const s of steps) {
    vars = vars.map(v => ({ ...v, changed: false, fresh: false }));
    for (const [name, type, value, isConst] of (s.new ? (Array.isArray(s.new[0]) ? s.new : [s.new]) : [])) {
      vars.push({ name, type, value, isConst: !!isConst, addr, size: SIZES[type] || 4, fresh: true });
      addr += SIZES[type] || 4;
    }
    for (const [name, value] of Object.entries(s.set || {})) {
      const v = vars.find(x => x.name === name);
      if (v) { v.value = value; v.changed = true; }
    }
    outText += (s.in ? `\u0000${s.in}\u0001` : "") + (s.out || "");
    states.push({ line: s.line, msg: s.msg || "", vars: vars.map(v => ({ ...v })), out: outText });
  }
  const ramBytes = Math.max(16, Math.ceil((addr - BASE_ADDR) / 8) * 8);

  el.innerHTML = "";
  el.appendChild(h(`<div class="sp-head"><span class="lbl">👣 ${esc(data.title || "Step by step")}<small>the arrow ➜ marks the line that just ran</small></span></div>`));
  const body = h(`<div class="sp-body"><div class="sp-code"></div><div class="sp-right">
      <div class="sp-section sp-msg"></div>
      <div class="sp-section" ${data.vars === false ? "hidden" : ""}><h5><span>Variables (boxes in memory)</span></h5><div class="sp-vars"></div></div>
      ${showRam ? `<div class="sp-section"><h5><span>RAM · each cell is 1 byte</span><span>address ↓</span></h5><div class="ram"></div></div>` : ""}
      <div class="sp-section"><h5><span>Screen (console)</span></h5><div class="sp-console"></div></div>
    </div></div>`);
  el.appendChild(body);
  const ctrl = h(`<div class="sp-ctrl">
      <button class="first" title="Back to the start">⏮</button>
      <button class="prev">◀ Back</button>
      <button class="next primary">Next ▶</button>
      <span class="count"></span>
      <div class="sp-track">${steps.map((_, i) => `<i data-i="${i}" title="Step ${i + 1}"></i>`).join("")}</div>
    </div>`);
  el.appendChild(ctrl);

  const codeBox = $(".sp-code", body);
  code.forEach((ln, i) => codeBox.appendChild(h(`<div class="sp-line"><span class="arrow">➜</span><span class="n">${i + 1}</span><span>${highlight(ln) || " "}</span></div>`)));
  const lines = $$(".sp-line", codeBox);
  const msg = $(".sp-msg", body), varsBox = $(".sp-vars", body), ram = $(".ram", body), con = $(".sp-console", body);
  let i = 0, prevI = -1;

  function render() {
    const s = states[i];
    lines.forEach((l, k) => l.classList.toggle("cur", k + 1 === s.line));
    msg.innerHTML = s.msg;

    // Variable boxes
    const forward = i === prevI + 1;
    varsBox.innerHTML = s.vars.length ? "" : `<span class="empty">No variables yet.</span>`;
    for (const v of s.vars) {
      const garbage = v.value === null || v.value === undefined;
      const box = h(`<div class="vbox ${v.type} ${v.isConst ? "const" : ""}">
          <div class="vname">${esc(v.name)}</div>
          <div class="vval ${garbage ? "garbage" : ""} ${forward && v.changed ? "flash" : ""}" title="${garbage ? "Uninitialized: contains garbage" : ""}">${garbage ? "?" : esc(v.value)}</div>
          <div class="vmeta"><span class="tt">${v.isConst ? "const " : ""}${v.type}</span><span>@${v.addr}</span></div>
        </div>`);
      if (!(forward && v.fresh)) box.style.animation = "none";
      varsBox.appendChild(box);
    }

    // RAM strip
    if (ram) {
      ram.innerHTML = "";
      let a = BASE_ADDR, prevNarrow = false, prevLow = false;
      for (const v of s.vars) {
        // Consecutive 1–2 byte variables: alternate the label height so they don't overlap
        const narrow = v.size <= 2, low = narrow && prevNarrow && !prevLow;
        prevNarrow = narrow; prevLow = low;
        const g = h(`<div class="grp" style="--c: var(--t-${v.type})" title="${esc(v.name)}: ${v.type}, ${v.size} byte(s), address ${v.addr}"><div class="cells"></div><div class="addrs"></div><div class="gname ${low ? "low" : ""}"><span>${esc(v.name)}</span></div></div>`);
        for (let k = 0; k < v.size; k++) {
          $(".cells", g).appendChild(h(`<div class="box"></div>`));
          $(".addrs", g).appendChild(h(`<span>${a + k}</span>`));
        }
        ram.appendChild(g); a += v.size;
      }
      for (; a < BASE_ADDR + ramBytes; a++) ram.appendChild(h(`<div class="grp free"><div class="cells"><div class="box"></div></div><div class="addrs"><span>${a}</span></div><div class="gname"></div></div>`));
    }

    // Console
    con.innerHTML = esc(s.out).replace(/\u0000(.*?)\u0001/gs, (_, t) => `<span class="typed">${t}</span>`) + `<span class="cursor"></span>`;

    $(".first", ctrl).disabled = $(".prev", ctrl).disabled = i === 0;
    $(".next", ctrl).disabled = i === steps.length - 1;
    $(".next", ctrl).textContent = i === steps.length - 1 ? "Done ✓" : "Next ▶";
    $(".count", ctrl).textContent = `Step ${i + 1} of ${steps.length}`;
    $$(".sp-track i", ctrl).forEach((d, k) => d.classList.toggle("on", k <= i));
    if (i === steps.length - 1) Progress.done(el.dataset.activity);
    prevI = i;
  }
  const go = k => { i = Math.max(0, Math.min(steps.length - 1, k)); render(); };
  $(".first", ctrl).onclick = () => go(0);
  $(".prev", ctrl).onclick = () => go(i - 1);
  $(".next", ctrl).onclick = () => go(i + 1);
  $$(".sp-track i", ctrl).forEach(d => d.onclick = () => { prevI = +d.dataset.i - 1; go(+d.dataset.i); });
  el.tabIndex = 0;
  el.addEventListener("keydown", e => {
    if (e.target !== el) return;
    if (e.key === "ArrowRight") { e.preventDefault(); go(i + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(i - 1); }
  });
  render();
}

export { initStepper };
