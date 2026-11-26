/* Multiple-choice question (.quiz). */
import { $, $$, h } from "../core/dom.js";
import { Progress } from "../core/progress.js";

/* ---------------------------------------------------------------------------
   Multiple-choice questions
   ------------------------------------------------------------------------- */
function initQuiz(el) {
  const opts = $$(".opt", el);
  const fb = h(`<div class="fb"></div>`); el.appendChild(fb);
  const explain = $(".explain", el); if (explain) explain.hidden = true;
  opts.forEach((o, k) => {
    o.insertAdjacentHTML("afterbegin", `<span class="k">${"ABCDEF"[k]}</span>`);
    o.addEventListener("click", () => {
      if (o.hasAttribute("data-ok")) {
        o.classList.add("right");
        opts.forEach(x => x.disabled = true);
        fb.className = "fb show ok";
        fb.innerHTML = `<p><b>Correct!</b></p>` + (explain ? explain.innerHTML : "");
        el.classList.add("solved");
        Progress.done(el.dataset.activity);
      } else {
        o.classList.add("wrong"); o.disabled = true;
        fb.className = "fb show no";
        fb.innerHTML = `<p><b>Not quite.</b> ${o.dataset.fb || "Try again."}</p>`;
      }
    });
  });
  if (Progress.isDone(el.dataset.activity)) el.classList.add("solved");
}

export { initQuiz };
