/* Runnable code cell (.runnable) and auto-graded exercise (.exercise with script.ex-tests). */
import { $, esc, h, dedent } from "../core/dom.js";
import { LESSON, Progress } from "../core/progress.js";
import { confetti } from "../core/confetti.js";
import { CompilerError, runCode, COMPILER_HELP, RUN_SECONDS } from "../core/api.js";
import { parseDiagnostics, diagHTML } from "../core/diagnostics.js";
import { makeEditor } from "../core/editor.js";

/* ---------------------------------------------------------------------------
   Runnable cell
   ------------------------------------------------------------------------- */
const norm = s => (s || "").replace(/\r/g, "").split("\n").map(l => l.trimEnd()).join("\n").replace(/\n+$/, "");

/** Why a run that printed the right thing still doesn't count. */
const endedBadly = r => r.timeout ? "the program never finished."
  : r.exit_code < 0 ? "the program crashed before it ended."
  : `the program ended with code ${r.exit_code} instead of 0. Check the <code>return</code>.`;

function initRunnable(el) {
  const original = dedent($('script[type="text/x-c++"]', el).textContent);
  const ex = el.closest(".exercise");
  const testsEl = ex && $('script[type="application/json"].ex-tests', ex);
  const tests = testsEl ? JSON.parse(testsEl.textContent) : null;
  const key = el.dataset.id ? `course.code.${LESSON}.${el.dataset.id}` : null;
  const saved = key && localStorage.getItem(key);
  const hasStdin = el.hasAttribute("data-stdin");
  const title = el.dataset.title || "Try it";

  el.innerHTML = "";
  el.appendChild(h(`<div class="rn-head">
      <div class="dots"><i></i><i></i><i></i></div>
      <div class="title"><b>${esc(title)}</b> &nbsp;main.cpp</div>
      <button class="rn-btn reset" title="Go back to the original code">↺ Reset</button>
      ${tests ? `<button class="rn-btn check" title="Test with several inputs">✓ Check</button>` : ""}
      <button class="rn-btn run" title="Ctrl/⌘ + Enter">▶ Run</button>
    </div>`));
  const edHost = h(`<div></div>`); el.appendChild(edHost);
  const io = h(`<div class="rn-io ${hasStdin ? "has-stdin" : ""}">
      ${hasStdin ? `<div class="rn-pane"><h5>⌨ Input (keyboard)</h5><textarea class="stdin" rows="2" spellcheck="false" placeholder="What the user would type"></textarea></div>` : ""}
      <div class="rn-pane"><h5>🖥 Output <span class="st"></span></h5><pre class="out"><span class="o-info">Press ▶ Run (or Ctrl/⌘ + Enter) to see what the program does.</span></pre></div>
    </div>`);
  el.appendChild(io);
  const help = h(`<div class="rn-help" hidden></div>`); el.appendChild(help);

  const out = $(".out", io), st = $(".st", io), stdin = $(".stdin", io);
  if (stdin) stdin.value = el.dataset.stdin || "";
  const btnRun = $(".run", el), btnCheck = $(".check", el);

  const ed = makeEditor(edHost, saved || original, {
    onChange: v => { if (key) { v === original ? localStorage.removeItem(key) : localStorage.setItem(key, v); } },
    onRun: () => (tests ? check() : run()),
  });

  function setHelp(kind, ico, html) {
    if (!html) { help.hidden = true; return; }
    help.hidden = false; help.className = "rn-help " + kind;
    help.innerHTML = `<div class="ico">${ico}</div><div>${html}</div>`;
  }
  function busy(b) {
    btnRun.disabled = b; if (btnCheck) btnCheck.disabled = b;
    if (b) { st.className = "st busy"; st.textContent = "compiling…"; }
  }
  const status = text => { st.className = "st busy"; st.textContent = text; };
  function compilerFail(e) {
    out.innerHTML = `<span class="o-err">The C++ compiler is not available.</span>`;
    st.className = "st bad"; st.textContent = "no compiler";
    setHelp("err", "🔌", COMPILER_HELP + `<p class="detail">Details: ${esc(e.message)}</p>`);
  }

  /** Shows a result; returns true if it compiled. */
  function show(r) {
    const diags = parseDiagnostics(r.compile_output);
    ed.mark(diags.filter(d => d.kind === "error").map(d => d.line));
    if (r.stage === "compile") {
      out.innerHTML = `<span class="o-err">✖ It didn't compile, so the program did not run.</span>`;
      st.className = "st bad"; st.textContent = "compile error";
      setHelp("err", "🛠", diags.length ? diagHTML(diags, r.compile_output, "error") : `<pre>${esc(r.compile_output)}</pre>`);
      return false;
    }
    let html = r.stdout ? esc(r.stdout) : `<span class="o-info">(the program printed nothing)</span>`;
    if (r.stderr) html += `<span class="o-err">${esc(r.stderr)}</span>`;
    if (r.timeout) {
      html += `\n<span class="o-err">⏱ The program took more than ${RUN_SECONDS} seconds and was stopped.</span>`;
      st.className = "st bad"; st.textContent = "timed out";
      setHelp("err", "⏱", `<p>Your program didn't finish in time. Is it waiting for <code>cin</code> data you didn't type in <b>Input</b>? Or does it have a loop that never ends?</p>`);
      out.innerHTML = html;
      return true;
    }
    if (r.exit_code === 0) { st.className = "st ok"; st.textContent = "✔ finished OK"; }
    else { st.className = "st bad"; st.textContent = r.exit_code < 0 ? "✖ the program crashed" : `exited with code ${r.exit_code}`; }
    out.innerHTML = html;
    const warns = diags.filter(d => d.kind === "warning");
    setHelp("", "⚠️", warns.length ? diagHTML(diags, r.compile_output, "warning") : "");
    return true;
  }

  // Lets a .solution in the same exercise know the student has tried before peeking.
  const attempted = () => { if (ex) ex.dataset.attempted = "1"; };

  async function run() {
    attempted();
    busy(true);
    try { show(await runCode(ed.get(), stdin ? stdin.value : "", { onStatus: status })); }
    catch (e) { if (e instanceof CompilerError) compilerFail(e); else throw e; }
    finally { busy(false); }
  }

  async function check() {
    attempted();
    busy(true);
    try {
      const rows = [];
      let allOk = true;
      for (const t of tests) {
        const r = await runCode(ed.get(), t.stdin || "", { onStatus: status });
        if (r.stage === "compile") { show(r); return; }
        const same = norm(r.stdout) === norm(t.out), ok = r.ok && same;   // r.ok: it also ended without an error
        allOk = allOk && ok;
        rows.push({ t, r, ok, same });
      }
      show(rows[0].r);
      if (stdin && tests[0].stdin !== undefined) stdin.value = tests[0].stdin;
      const body = rows.map(({ t, r, ok, same }, i) => `<div class="test-row"><div>${ok ? "✅" : "❌"}</div><div>
          <b>Test ${i + 1}</b>${t.stdin ? ` — input: <code>${esc(t.stdin.trim()).replace(/\n/g, " ⏎ ")}</code>` : ""}
          ${ok ? "" : same ? `<div>The output matches, but ${endedBadly(r)}</div>` : `<div class="cols"><div>Expected:<pre>${esc(norm(t.out)) || " "}</pre></div><div>Your program printed:<pre>${esc(norm(r.stdout)) || "(nothing)"}</pre></div></div>${r.ok ? "" : `<div>Also, ${endedBadly(r)}</div>`}`}
        </div></div>`).join("");
      if (allOk) {
        setHelp("good", "🎉", `<p><b>Excellent! Your program passed every test.</b></p><div class="tests">${body}</div>`);
        if (ex) { ex.classList.add("done"); Progress.done(ex.dataset.activity); confetti(btnCheck); }
      } else {
        setHelp("err", "🔍", rows.every(x => x.same)
          ? `<p><b>Almost.</b> The output is right, but the program doesn't end correctly.</p><div class="tests">${body}</div>`
          : `<p><b>Almost.</b> Some tests don't match. Compare character by character: spaces, capital letters and line breaks all count.</p><div class="tests">${body}</div>`);
      }
    } catch (e) { if (e instanceof CompilerError) compilerFail(e); else throw e; }
    finally { busy(false); }
  }

  btnRun.addEventListener("click", run);
  if (btnCheck) btnCheck.addEventListener("click", check);
  $(".reset", el).addEventListener("click", () => {
    if (ed.get() !== original && !confirm("Go back to the original code? Your changes in this cell will be lost.")) return;
    ed.set(original); setHelp("", "", "");
  });
  if (ex && Progress.isDone(ex.dataset.activity)) ex.classList.add("done");
}

export { initRunnable };
