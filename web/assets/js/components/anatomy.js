/* Anatomy of a line of code (.anatomy). */
import { $$, esc, h } from "../core/dom.js";
import { highlight } from "../core/highlight.js";

/* ---------------------------------------------------------------------------
   Anatomy of a line of code
   ------------------------------------------------------------------------- */
function initAnatomy(el) {
  const parts = JSON.parse(el.dataset.parts);
  const say = h(`<div class="anatomy-say">👆 Hover over (or tap) each part to see what it means.</div>`);
  el.innerHTML = "";
  parts.forEach(([tok, lab, color, text]) => {
    const p = h(`<div class="part" style="--c:${color}" tabindex="0"><div class="tok">${highlight(tok)}</div><div class="bracket"></div><div class="lab">${esc(lab)}</div></div>`);
    const showIt = () => { $$(".part", el).forEach(x => x.classList.remove("hl")); p.classList.add("hl"); say.innerHTML = text; };
    p.addEventListener("mouseenter", showIt); p.addEventListener("focus", showIt); p.addEventListener("click", showIt);
    el.appendChild(p);
  });
  el.after(say);
}

export { initAnatomy };
