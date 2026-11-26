/* Solution of a "write code" exercise (.solution inside an .exercise).
   Hidden behind a button; asks for confirmation if the student hasn't run their code yet.
   The solution is a complete program with a Copy button, so it can replace the cell's code. */
import { $, esc, h, dedent } from "../core/dom.js";
import { highlight } from "../core/highlight.js";
import { copyText } from "../core/clipboard.js";

function initSolution(el) {
  const code = dedent($('script[type="text/x-c++"]', el).textContent);
  const explain = $(".explain", el);
  const ex = el.closest(".exercise");
  el.innerHTML = "";
  const btn = h(`<button class="btn-ghost sol-show">👀 Show solution</button>`);
  const nudge = h(`<div class="sol-nudge" hidden>
      <p>🤔 <b>Have you tried it yet?</b> You learn much more by attempting it first, even if you get it wrong.
      Write your code and press ▶ Run at least once.</p>
      <button class="btn-ghost sol-anyway">Show it anyway</button>
    </div>`);
  const body = h(`<div class="sol-body" hidden>
      <div class="sol-head"><span>Solution</span><button class="btn-ghost sol-copy">📋 Copy</button></div>
      <pre class="code">${highlight(code.replace(/\n$/, ""))}</pre>
      ${explain ? `<div class="sol-explain">${explain.innerHTML}</div>` : ""}
      <p class="sol-tip">To try it: copy it, click inside the editor above, select everything (<kbd>Ctrl/⌘</kbd>+<kbd>A</kbd>) and paste (<kbd>Ctrl/⌘</kbd>+<kbd>V</kbd>). There are usually several correct solutions: yours may be different and still right.</p>
    </div>`);
  el.append(btn, nudge, body);

  // The button toggles: "Show solution" ⇄ "Hide solution". The try-first nudge appears only once.
  let seen = false;
  const setOpen = open => {
    if (open) seen = true;
    body.hidden = !open; nudge.hidden = true; btn.hidden = false;
    btn.textContent = open ? "🙈 Hide solution" : "👀 Show solution";
    btn.setAttribute("aria-expanded", String(open));
  };
  btn.setAttribute("aria-expanded", "false");
  btn.onclick = () => {
    if (!body.hidden) setOpen(false);
    else if (ex && !ex.dataset.attempted && !seen) { nudge.hidden = false; btn.hidden = true; }
    else setOpen(true);
  };
  $(".sol-anyway", nudge).onclick = () => setOpen(true);
  const copy = $(".sol-copy", body);
  copy.onclick = async () => {
    const ok = await copyText(code);
    copy.textContent = ok ? "✓ Copied" : "Copy failed: select the code by hand";
    setTimeout(() => { copy.textContent = "📋 Copy"; }, 2500);
  };
}

export { initSolution };
