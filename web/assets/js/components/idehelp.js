/* Help ladder for an end-of-lesson IDE problem (.ide-help inside an .ide-ex card).

   The solution is a backup, so it sits at the end of a ladder:
     🧪 test cases (always available)  →  💡 Hint 1  →  💡 Hint 2 …  →  🔑 Solution
   Each step unlocks once the previous one has been opened, and the solution is behind a short
   "Before you look" checklist. Every step is a Show/Hide toggle. There is deliberately no Copy button:
   students type the program themselves in their IDE.

   Markup (static content; this module only adds the behavior):
     <script type="application/json" class="ide-tests">[{"stdin":"…","out":"…"}]</script>  (write cards that read input)
     <div class="ide-help">
       <div class="hint">…</div> …
       <div class="answer" [data-expect="compile-error"]>
         <script type="text/x-c++">complete program</script>
         <script type="text/plain" class="expected">exact output</script>   (reading cards)
         <script type="text/x-c++" class="fixed">repaired program</script>  (compile-error cards, optional; for the tests)
         <div class="explain">…</div>
       </div>
     </div> */
import { $, $$, esc, h, dedent } from "../core/dom.js";
import { highlight } from "../core/highlight.js";

const CHECKLIST = {
  noInput: [   // write cards whose program reads nothing: there is a single expected output and no test cases
    "I wrote my own version and compiled it.",
    "I compared my output with the expected one, character by character.",
    "I read the hints and tried again.",
    "If my output was different, I followed my program line by line on paper to find where.",
  ],
  write: [
    "I wrote my own version and compiled it.",
    "I tested it with the example input and the test cases.",
    "I read the hints and tried again.",
    "I traced my program (on paper or with the debugger) to find where it goes wrong.",
  ],
  reading: [
    "I wrote down my answers before running anything.",
    "I made a trace table (or listed the errors line by line).",
    "I read the hints and checked my answers again.",
    "I ran the program in my IDE and compared the result with my prediction.",
  ],
};

function testsTable(tests) {
  const rows = tests.map(t => `<tr><td><pre>${esc(t.stdin)}</pre></td><td><pre>${esc(t.out)}</pre></td></tr>`).join("");
  return `<details class="ih-tests">
      <summary>🧪 More test cases (${tests.length}): check your program with them before opening any help</summary>
      <table><thead><tr><th>Input</th><th>Expected output</th></tr></thead><tbody>${rows}</tbody></table>
    </details>`;
}

function initIdeHelp(el) {
  const card = el.closest(".ide-ex");
  const reading = card?.classList.contains("reading");
  const testsEl = card && $("script.ide-tests", card);
  const hints = $$(".hint", el);
  const answer = $(".answer", el);
  const code = answer && $('script[type="text/x-c++"]', answer);
  const expected = answer && $("script.expected", answer);
  const broken = answer?.dataset.expect === "compile-error";
  const explain = answer && $(".explain", answer);

  const steps = hints.map((hint, i) => ({ label: `Hint ${i + 1}`, icon: "💡", panel: h(`<div class="ih-panel ih-hint" hidden><h5>Hint ${i + 1}</h5></div>`), content: hint }));
  const solLabel = reading ? "answers" : "solution";
  const solBody = h(`<div class="ih-panel sol-body" hidden>
      <div class="sol-head"><span>${reading ? "Answers" : "One possible solution"}</span></div>
      ${!reading && code ? `<pre class="code">${highlight(dedent(code.textContent).replace(/\n$/, ""))}</pre>` : ""}
      ${reading && expected ? `<div class="ih-output"><h5>${broken ? "Once repaired, the program prints" : "The program prints"}</h5><pre class="pd-out">${esc(dedent(expected.textContent).replace(/\n$/, ""))}</pre></div>` : ""}
      ${explain ? `<div class="sol-explain">${explain.innerHTML}</div>` : ""}
      <p class="sol-tip">${broken
        ? "Did you miss an error? Read that line again, symbol by symbol, and compare it with a line that is right."
        : reading ? "Got something different? Find the first line where your trace and the real program disagree: that’s the idea to review."
        : `If your program ${testsEl ? "passes every test case" : "prints exactly the expected output"} and your code follows the instructions, it is correct, even if it looks different. Now close this and, tomorrow, write the program again from memory: that is how it sticks.`}</p>
    </div>`);
  const gate = h(`<div class="ih-panel ih-gate" hidden>
      <p>🤔 <b>Before you look</b>, be honest with yourself:</p>
      ${CHECKLIST[reading ? "reading" : testsEl ? "write" : "noInput"].map(t => `<label><input type="checkbox"> ${t}</label>`).join("")}
      <button class="btn-ghost ih-unlock" disabled>🔑 Show the ${solLabel}</button>
    </div>`);
  steps.push({ label: reading ? "Answers" : "Solution", icon: "🔑", panel: solBody, gate });

  el.innerHTML = "";
  if (testsEl) el.append(h(testsTable(JSON.parse(testsEl.textContent))));
  const bar = h(`<div class="ih-steps"></div>`);
  el.append(bar);
  steps.forEach(s => {
    if (s.content) s.panel.append(...s.content.childNodes);
    s.btn = h(`<button class="btn-ghost ih-btn" aria-expanded="false"></button>`);
    bar.append(s.btn);
    if (s.gate) el.append(s.gate);
    el.append(s.panel);
  });

  let unlocked = 0, gatePassed = false;
  const isOpen = s => !s.panel.hidden || (!!s.gate && !s.gate.hidden);
  const render = () => steps.forEach((s, i) => {
    const open = isOpen(s);
    const locked = i > unlocked;
    s.btn.disabled = locked;
    s.btn.title = locked ? `Open ${steps[i - 1].label} first` : "";
    s.btn.textContent = locked ? `🔒 ${s.label}` : open ? `🙈 Hide ${s.label.toLowerCase()}` : `${s.icon} ${s.label}`;
    s.btn.setAttribute("aria-expanded", String(open));
    s.btn.classList.toggle("open", open);
  });
  steps.forEach((s, i) => {
    s.btn.onclick = () => {
      if (isOpen(s)) { s.panel.hidden = true; if (s.gate) s.gate.hidden = true; }
      else if (s.gate && !gatePassed) s.gate.hidden = false;
      else { s.panel.hidden = false; unlocked = Math.max(unlocked, i + 1); }
      render();
    };
  });

  const boxes = $$('input[type="checkbox"]', gate), unlock = $(".ih-unlock", gate);
  boxes.forEach(b => { b.onchange = () => { unlock.disabled = !boxes.every(x => x.checked); }; });
  unlock.onclick = () => { gatePassed = true; gate.hidden = true; solBody.hidden = false; render(); };
  render();
}

export { initIdeHelp };
