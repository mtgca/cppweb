/* Valid/invalid identifier sorter (.namer). */
import { $$, esc, h } from "../core/dom.js";
import { Progress } from "../core/progress.js";

/* ---------------------------------------------------------------------------
   Valid-name sorter
   ------------------------------------------------------------------------- */
function initNamer(el) {
  const items = $$(".nm", el);
  const score = h(`<div class="namer-score"></div>`); el.after(score);
  let answered = 0, right = 0;
  items.forEach(it => {
    const word = it.textContent.trim(), valid = it.dataset.valid === "1";
    it.innerHTML = `<div class="w">${esc(word)}</div>
      <div class="b"><button data-v="1">✓ valid</button><button data-v="0">✗ invalid</button></div>
      <div class="why">${valid ? "✓ Valid. " : "✗ Invalid. "}${it.dataset.why || ""}</div>`;
    $$("button", it).forEach(b => b.onclick = () => {
      const ok = (b.dataset.v === "1") === valid;
      it.classList.add(ok ? "right" : "wrong");
      $$("button", it).forEach(x => x.disabled = true);
      answered++; if (ok) right++;
      score.textContent = `You got ${right} of ${answered} right` + (answered === items.length ? (right === items.length ? " — perfect! 🏆" : " — review the explanations in red.") : "");
      if (answered === items.length) Progress.done(el.dataset.activity);
    });
  });
}

export { initNamer };
