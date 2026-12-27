/* Entry point for lesson pages: activates every component found in the page.
   Each component is enabled by a CSS class; see CLAUDE.md for the markup of each one. */
import { $, $$, esc, h, dedent } from "./core/dom.js";
import { highlight } from "./core/highlight.js";
import { Progress } from "./core/progress.js";
import { canRunCode, prepareCompiler } from "./core/api.js";
import { initPresent } from "./core/present.js";
import { initRunnable } from "./components/runnable.js";
import { initStepper } from "./components/stepper.js";
import { initQuiz } from "./components/quiz.js";
import { initNamer } from "./components/namer.js";
import { initAnatomy } from "./components/anatomy.js";
import { initBoxLab } from "./components/boxlab.js";
import { initTypeX } from "./components/typex.js";
import { initPredict } from "./components/predict.js";
import { initSolution } from "./components/solution.js";
import { initIdeHelp } from "./components/idehelp.js";

const COMPONENTS = {
  ".runnable": initRunnable,
  ".stepper": initStepper,
  ".quiz": initQuiz,
  ".namer": initNamer,
  ".anatomy": initAnatomy,
  ".boxlab": initBoxLab,
  ".typex": initTypeX,
  ".exercise.predict": initPredict,
  ".solution": initSolution,
  ".ide-help": initIdeHelp,
};

/** Numbers the exercises in order and labels their kind ("Write code", "Read the code", or data-kind). */
function labelExercises() {
  $$(".exercise").forEach((ex, i) => {
    const kind = ex.dataset.kind || (ex.classList.contains("predict") ? "🔍 Read the code" : "✍️ Write code");
    const tag = $(".ex-tag", ex) || ex.insertBefore(h(`<span class="ex-tag"></span>`), ex.firstChild);
    tag.textContent = `Exercise ${i + 1} · ${kind}`;
  });
}

/** Builds the sidebar table of contents from h2[id] and highlights the current section. */
function initToc() {
  const toc = $(".toc ol"); if (!toc) return;
  const hs = $$("article h2[id]");
  hs.forEach(hd => toc.appendChild(h(`<li><a href="#${hd.id}">${esc(hd.dataset.toc || hd.textContent.replace(/^\d+\s*/, ""))}</a></li>`)));
  const links = $$("a", toc);
  const update = () => {
    let cur = hs[0];
    for (const hd of hs) if (hd.getBoundingClientRect().top < 140) cur = hd;
    links.forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + cur.id));
  };
  addEventListener("scroll", update, { passive: true });
  update();
}

// Module scripts run after the document is parsed, so the DOM is ready here.
labelExercises();
$$("pre.code").forEach(p => { p.innerHTML = highlight(dedent(p.textContent).replace(/\n$/, "")); });
for (const [selector, init] of Object.entries(COMPONENTS)) $$(selector).forEach(init);
initToc();
Progress.render();
initPresent();
if (!canRunCode()) $(".server-banner")?.classList.add("show");
// Get the compiler ready while the student reads, so the first ▶ Run doesn't wait for the download.
if ($(".runnable, .exercise.predict")) (window.requestIdleCallback || setTimeout)(prepareCompiler);
