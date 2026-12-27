/* "Read the code" exercise (.exercise.predict): the student predicts the program's exact output,
   checks it, can reveal the answer (with explanation), and finally run the real program.

   Markup:
     <div class="exercise predict" data-activity="p-x" [data-stdin="5 2"]>
       <h3>…</h3><p>question…</p>
       <script type="text/x-c++">full program</script>
       <script type="text/plain" class="expected">exact output</script>
       <div class="explain">HTML shown with the answer</div>
     </div> */
import { $, esc, h, dedent } from "../core/dom.js";
import { highlight } from "../core/highlight.js";
import { Progress } from "../core/progress.js";
import { CompilerError, runCode, COMPILER_HELP } from "../core/api.js";

const norm = s => (s || "").replace(/\r/g, "").split("\n").map(l => l.trimEnd()).join("\n").replace(/^\n+|\n+$/g, "");

function initPredict(el) {
  const codeEl = $('script[type="text/x-c++"]', el), expEl = $("script.expected", el), explainEl = $(".explain", el);
  const code = dedent(codeEl.textContent);
  const expected = norm(expEl.textContent);
  const stdin = el.dataset.stdin;
  const lines = expected.split("\n").length;
  codeEl.remove(); expEl.remove(); if (explainEl) explainEl.remove();

  const ui = h(`<div class="pd">
      <pre class="code">${highlight(code.replace(/\n$/, ""))}</pre>
      ${stdin !== undefined ? `<div class="pd-input">⌨ The user types: <code>${esc(stdin)}</code> and presses Enter</div>` : ""}
      <label class="pd-label">What does the program print? Write the <b>exact</b> output (${lines} line${lines > 1 ? "s" : ""}):</label>
      <textarea class="pd-answer" rows="${Math.max(2, lines)}" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="Type the output here, exactly as it would appear on screen"></textarea>
      <div class="pd-actions"><button class="btn pd-check">Check my answer</button><button class="btn-ghost pd-reveal">👀 Show answer</button></div>
      <div class="pd-fb" hidden></div>
      <div class="pd-solution" hidden>
        <div class="pd-cols"><div><h5>Output</h5><pre class="pd-out">${esc(expected)}</pre></div></div>
        ${explainEl ? `<div class="sol-explain">${explainEl.innerHTML}</div>` : ""}
        <button class="btn-ghost pd-run">▶ Run the real program to confirm</button>
        <pre class="pd-real" hidden></pre>
      </div>
    </div>`);
  el.appendChild(ui);
  const answer = $(".pd-answer", ui), fb = $(".pd-fb", ui), sol = $(".pd-solution", ui);
  let attempts = 0;

  const say = (cls, html) => { fb.hidden = false; fb.className = "pd-fb " + cls; fb.innerHTML = html; };
  // The reveal button toggles: "Show answer" ⇄ "Hide answer". The try-first nudge appears only once.
  const revealBtn = $(".pd-reveal", ui);
  let seen = false;
  const setOpen = open => {
    if (open) seen = true;
    sol.hidden = !open;
    revealBtn.textContent = open ? "🙈 Hide answer" : "👀 Show answer";
    revealBtn.setAttribute("aria-expanded", String(open));
  };
  revealBtn.setAttribute("aria-expanded", "false");
  const reveal = () => {
    setOpen(true);
    if (attempts > 0) Progress.done(el.dataset.activity);
  };

  $(".pd-check", ui).onclick = () => {
    const mine = norm(answer.value);
    if (!mine) { say("no", "Write your prediction first."); return; }
    attempts++;
    el.dataset.attempted = "1";
    if (mine === expected) {
      say("ok", "<b>Correct!</b> You traced the program exactly right.");
      el.classList.add("done");
      reveal();
      return;
    }
    const a = mine.split("\n"), b = expected.split("\n");
    let same = 0;
    while (same < a.length && same < b.length && a[same] === b[same]) same++;
    let msg;
    if (mine.replace(/\s+/g, "") === expected.replace(/\s+/g, ""))
      msg = "The values are right, but the <b>spaces or line breaks</b> differ. Remember: <code>cout</code> only prints the spaces you write, and only <code>endl</code> (or <code>\\n</code>) starts a new line.";
    else if (same > 0)
      msg = `Your first ${same} line${same > 1 ? "s are" : " is"} right; check line ${same + 1}. Trace the program line by line, writing down each variable's value.`;
    else
      msg = "Trace the program line by line on paper, writing down each variable's value after every line.";
    say("no", `<b>Not quite.</b> ${msg}${attempts >= 2 ? " You can also reveal the answer." : ""}`);
  };

  revealBtn.onclick = () => {
    if (!sol.hidden) setOpen(false);
    else if (attempts === 0 && !seen) {
      say("nudge", `🤔 <b>Make a prediction first</b>: even a wrong guess helps you learn. <button class="btn-ghost pd-anyway">Show it anyway</button>`);
      $(".pd-anyway", fb).onclick = () => { fb.hidden = true; reveal(); };
    } else reveal();
  };

  $(".pd-run", ui).onclick = async () => {
    const real = $(".pd-real", ui);
    real.hidden = false; real.textContent = "compiling…";
    try {
      const r = await runCode(code, stdin || "", { onStatus: s => { real.textContent = s; } });
      real.textContent = r.stage === "compile" ? "It did not compile:\n" + r.compile_output : (r.stdout || "(nothing printed)");
    } catch (e) {
      if (!(e instanceof CompilerError)) throw e;
      real.hidden = true;
      say("no", COMPILER_HELP);
    }
  };
}

export { initPredict };
