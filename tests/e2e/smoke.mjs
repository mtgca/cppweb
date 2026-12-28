// End-to-end smoke test: starts the server, opens pages in headless Chrome and checks that
// every component renders and that code really compiles and runs in the browser.
// Needs Node 22+, Google Chrome and the in-browser toolchain (python3 -m server.vendor).
//
//   node tests/e2e/smoke.mjs              (from the repo root)
//   CHROME=/path/to/chrome node tests/e2e/smoke.mjs
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
// A free port, so a server left running from an earlier run can't answer in place of this one.
const PORT = await new Promise(r => { const s = createServer().listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => r(p)); }); });
const BASE = `http://localhost:${PORT}`;
const sleep = ms => new Promise(r => setTimeout(r, ms));
let failures = 0;
const check = (name, ok, detail = "") => { console.log(`${ok ? "✔" : "✘"} ${name}${ok ? "" : "  → " + detail}`); if (!ok) failures++; };

const server = spawn("python3", ["-m", "server", "--port", String(PORT), "--no-browser"], { stdio: "ignore" });
const profile = mkdtempSync(join(tmpdir(), "cppweb-e2e-"));
const debugPort = 9400 + Math.floor(Math.random() * 400);
const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profile}`,
  "--no-first-run", ...(process.env.CI ? ["--no-sandbox"] : []), "about:blank"], { stdio: "ignore" });

async function connect() {
  for (let i = 0; i < 150; i++) {   // up to 30 s: GitHub’s machines can be slow to start Chrome
    try {
      const page = (await (await fetch(`http://127.0.0.1:${debugPort}/json`)).json()).find(t => t.type === "page");
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await sleep(200);
  }
  throw new Error("Chrome did not start (set CHROME to its path)");
}

try {
  const ws = new WebSocket(await connect());
  await new Promise(r => ws.addEventListener("open", r));
  let id = 0; const pending = new Map(), errors = [];
  ws.addEventListener("message", ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === "Log.entryAdded" && m.params.entry.level === "error" && !/favicon/.test(m.params.entry.url || "")) errors.push(m.params.entry.text);
  });
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const evaluate = async expr => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result.result.value;
  const open = async path => { errors.length = 0; await send("Page.navigate", { url: BASE + path }); await sleep(1500); };
  const waitFor = async (expr, ms = 15000) => { for (let t = 0; t < ms; t += 250) { if (await evaluate(expr)) return true; await sleep(250); } return false; };
  await send("Runtime.enable"); await send("Page.enable"); await send("Log.enable");
  for (let i = 0; i < 40 && !(await fetch(BASE + "/").then(r => r.ok, () => false)); i++) await sleep(250);

  // Home
  await open("/");
  check("home: syllabus lists 15 lessons", await evaluate(`document.querySelectorAll(".mod").length`) === 15);
  check("home: no JS errors", errors.length === 0, errors.join(" | "));

  check("home: Start opens lesson 0", await evaluate(`document.querySelector(".cta").getAttribute("href") === "lessons/00-first-program.html" && document.querySelector("a.mod").getAttribute("href") === "lessons/00-first-program.html"`));

  // Lesson 0
  await evaluate(`document.querySelector(".cta").click()`); await sleep(1500);
  check("home: the Start button leads to a working lesson", await evaluate(`document.body.dataset.lesson === "00-first-program" && !!document.querySelector(".toc li")`));
  check("lesson 0: stepper without variables hides their panel", await evaluate(`!document.querySelector(".stepper .sp-vars").closest(".sp-section").checkVisibility() && document.querySelector(".stepper .sp-console").checkVisibility()`));
  check("lesson 0: IDE cards without input have no test cases", await evaluate(`document.querySelectorAll(".ide-ex .ih-steps").length === 6 && !document.querySelector(".ih-tests")`));
  const l0 = async (act, re) => { await evaluate(`document.querySelector('[data-activity="${act}"] .check').click()`);
    return waitFor(`${re}.test(document.querySelector('[data-activity="${act}"] .rn-help').textContent)`, 90000); };
  check("lesson 0: a missing semicolon is explained", await l0("ex-semicolon", "/Line 6:.*semicolon/"));
  await evaluate(`(() => { const e = document.querySelector('[data-activity="ex-semicolon"]'), ta = e.querySelector("textarea"); ta.value = ta.value.replace('"Tuesday" << endl', '"Tuesday" << endl;'); ta.dispatchEvent(new Event("input")); e.querySelector(".check").click(); })()`);
  check("lesson 0: repairing the semicolon passes the exercise", await waitFor(`document.querySelector('[data-activity="ex-semicolon"]').classList.contains("done") && document.querySelector('[data-activity="ex-semicolon"] .out').textContent.includes("Tuesday\\nWednesday")`, 60000),
    await evaluate(`document.querySelector('[data-activity="ex-semicolon"] .rn-help').textContent`));
  check("lesson 0: an unclosed quote is explained", await l0("ex-three-bugs", "/Line 5:.*never closed/"),
    await evaluate(`document.querySelector('[data-activity="ex-three-bugs"] .rn-help').textContent`));
  await evaluate(`(() => { const ta = document.querySelector('[data-activity="ex-three-bugs"] textarea'); ta.value = ta.value.replace("dollar <<", 'dollar" <<'); ta.dispatchEvent(new Event("input")); })()`);
  check("lesson 0: a misspelled cout is explained", await l0("ex-three-bugs", "/Did you mean cout/"),
    await evaluate(`document.querySelector('[data-activity="ex-three-bugs"] .rn-help').textContent`));
  check("lesson 0: no JS errors", errors.length === 0, errors.join(" | "));

  // Lesson 1
  await open("/lessons/01-variables.html");
  const counts = JSON.parse(await evaluate(`JSON.stringify({
    runnable: document.querySelectorAll(".runnable .rn-head").length, stepper: document.querySelectorAll(".stepper .sp-body").length,
    quiz: document.querySelectorAll(".quiz .fb").length, namer: document.querySelectorAll(".nm .b").length,
    boxlab: document.querySelectorAll(".boxlab .token").length,
    toc: document.querySelectorAll(".toc li").length, banner: document.querySelector(".server-banner").classList.contains("show"),
    exercises: document.querySelectorAll(".exercise").length, labelled: document.querySelectorAll(".exercise > .ex-tag").length,
    predict: document.querySelectorAll(".exercise.predict .pd-answer").length,
    solutions: document.querySelectorAll(".solution .sol-show").length,
    codeExercises: document.querySelectorAll(".exercise:not(.predict)").length })`));
  check("lesson: every component rendered", counts.runnable > 0 && counts.stepper === 3 && counts.quiz === 4 &&
    counts.namer === 8 && counts.boxlab > 0 && counts.toc > 0, JSON.stringify(counts));
  check("lesson: every exercise is numbered", counts.exercises > 0 && counts.labelled === counts.exercises, JSON.stringify(counts));
  check("lesson: every write-code exercise has a solution", counts.solutions === counts.codeExercises, JSON.stringify(counts));
  check("lesson: read-the-code exercises rendered", counts.predict > 0, JSON.stringify(counts));

  // Read the code: wrong answer → feedback, right answer → solved
  const pd = `document.querySelector('.exercise.predict[data-activity="p-assign"]')`;
  await evaluate(`(() => { const e = ${pd}; e.querySelector(".pd-answer").value = "7 13"; e.querySelector(".pd-check").click(); })()`);
  check("predict: wrong answer gets feedback", await evaluate(`${pd}.querySelector(".pd-fb").classList.contains("no") && ${pd}.querySelector(".pd-solution").hidden`));
  await evaluate(`(() => { const e = ${pd}; e.querySelector(".pd-answer").value = "5 11"; e.querySelector(".pd-check").click(); })()`);
  check("predict: right answer reveals the explanation", await evaluate(`${pd}.classList.contains("done") && !${pd}.querySelector(".pd-solution").hidden`));
  await evaluate(`${pd}.querySelector(".pd-reveal").click()`);
  check("predict: the answer can be hidden again", await evaluate(`${pd}.querySelector(".pd-solution").hidden && /Show answer/.test(${pd}.querySelector(".pd-reveal").textContent)`));
  await evaluate(`${pd}.querySelector(".pd-reveal").click()`);
  check("predict: and shown again", await evaluate(`!${pd}.querySelector(".pd-solution").hidden`));

  // Write code: solution asks to try first, then shows code with a Copy button
  const sol = `document.querySelector('[data-activity="ex-square"] .solution')`;
  await evaluate(`${sol}.querySelector(".sol-show").click()`);
  check("solution: nudges before the first attempt", await evaluate(`!${sol}.querySelector(".sol-nudge").hidden && ${sol}.querySelector(".sol-body").hidden`));
  await evaluate(`${sol}.querySelector(".sol-anyway").click()`);
  check("solution: shows code and a Copy button", await evaluate(`!${sol}.querySelector(".sol-body").hidden && /side \\* side/.test(${sol}.querySelector("pre").textContent) && !!${sol}.querySelector(".sol-copy")`));
  await evaluate(`${sol}.querySelector(".sol-show").click()`);
  check("solution: can be hidden again", await evaluate(`${sol}.querySelector(".sol-body").hidden && /Show solution/.test(${sol}.querySelector(".sol-show").textContent)`));
  await evaluate(`${sol}.querySelector(".sol-show").click()`);
  check("solution: re-opens without nudging again", await evaluate(`!${sol}.querySelector(".sol-body").hidden && ${sol}.querySelector(".sol-nudge").hidden`));
  // Practice in your IDE: test cases → hints → checklist → solution, each step unlocking the next
  const card = `[...document.querySelectorAll(".ide-ex")].find(c => c.querySelector(".pid").textContent === "P2")`;
  const btns = `${card}.querySelectorAll(".ih-btn")`;
  const ide = JSON.parse(await evaluate(`JSON.stringify({ cards: document.querySelectorAll(".ide-ex").length,
    ladders: document.querySelectorAll(".ide-ex .ih-steps").length, tests: ${card}.querySelectorAll(".ih-tests tbody tr").length,
    locked: [...${btns}].map(b => b.disabled), open: ${card}.querySelectorAll(".ih-btn.open, .ih-btn[aria-expanded=true]").length })`));
  check("ide: every card has a help ladder", ide.cards > 0 && ide.ladders === ide.cards, JSON.stringify(ide));
  check("ide: test cases shown, only Hint 1 unlocked, nothing open", ide.tests >= 2 && JSON.stringify(ide.locked) === "[false,true,true]" && ide.open === 0, JSON.stringify(ide));
  await evaluate(`${btns}[0].click()`);
  check("ide: Hint 1 opens and unlocks Hint 2 only", await evaluate(`!${card}.querySelector(".ih-hint").hidden && !${btns}[1].disabled && ${btns}[2].disabled`));
  await evaluate(`${btns}[1].click(); ${btns}[2].click()`);
  check("ide: the solution asks for the checklist first", await evaluate(`!${card}.querySelector(".ih-gate").hidden && ${card}.querySelector(".ih-unlock").disabled && ${card}.querySelector(".sol-body").hidden`));
  await evaluate(`(() => { const bs = ${card}.querySelectorAll(".ih-gate input"); bs.forEach(b => { b.checked = true; b.dispatchEvent(new Event("change")); }); ${card}.querySelector(".ih-unlock").click(); })()`);
  check("ide: the checklist reveals the solution (no Copy button)", await evaluate(`!${card}.querySelector(".sol-body").hidden && /TAX_RATE = 0.15/.test(${card}.querySelector(".sol-body pre").textContent) && !${card}.querySelector(".sol-copy")`));
  await evaluate(`${btns}[2].click()`);
  check("ide: the solution can be hidden again", await evaluate(`${card}.querySelector(".sol-body").hidden && /Solution/.test(${btns}[2].textContent)`));

  check("lesson: file banner hidden (page served over http)", !counts.banner);
  await evaluate(`document.querySelector('.runnable[data-id="land"] .run').click()`);
  check("lesson: a cell compiles and runs in the browser", await waitFor(`document.querySelector('.runnable[data-id="land"] .out').textContent.includes("Perimeter: 70")`, 90000),
    await evaluate(`document.querySelector('.runnable[data-id="land"]').textContent.slice(-300)`));
  await evaluate(`(() => { const c = document.querySelector('.runnable[data-id="land"]'); const ta = c.querySelector("textarea");
    ta.value = "#include <iostream>\\nint main() { int n = 0; while (true) n++; }"; ta.dispatchEvent(new Event("input")); c.querySelector(".run").click(); })()`);
  check("lesson: an endless loop is stopped", await waitFor(`/timed out/.test(document.querySelector('.runnable[data-id="land"] .st').textContent)`, 20000),
    await evaluate(`document.querySelector('.runnable[data-id="land"] .st').textContent`));
  // The right output isn't enough: the program must also end without an error
  await evaluate(`(() => { const e = document.querySelector('[data-activity="ex-square"]'), ta = e.querySelector("textarea");
    ta.value = '#include <iostream>\\n#include <cstdlib>\\nusing namespace std;\\nint main() { cout << "Area: 36" << endl << "Perimeter: 24" << endl; abort(); }';
    ta.dispatchEvent(new Event("input")); e.querySelector(".check").click(); })()`);
  check("lesson: a program that crashes doesn't pass, even with the right output", await waitFor(`/The output is right, but/.test(document.querySelector('[data-activity="ex-square"] .rn-help').textContent)`, 60000) &&
    await evaluate(`!document.querySelector('[data-activity="ex-square"]').classList.contains("done")`),
    await evaluate(`document.querySelector('[data-activity="ex-square"] .rn-help').textContent`));
  // A crash that only happens in a later test must be reported too (the console shows the first test)
  await evaluate(`(() => { const e = document.querySelector('[data-activity="ex-rect"]'), ta = e.querySelector("textarea");
    ta.value = '#include <iostream>\\n#include <cstdlib>\\nusing namespace std;\\nint main() { int b, h; cin >> b >> h; if (b == 10) abort(); cout << "Area: " << b * h << endl << "Perimeter: " << 2 * b + 2 * h << endl; }';
    ta.dispatchEvent(new Event("input")); e.querySelector(".check").click(); })()`);
  check("lesson: a crash in a later test is reported", await waitFor(`/Also, the program crashed/.test(document.querySelector('[data-activity="ex-rect"] .rn-help').textContent)`, 60000),
    await evaluate(`document.querySelector('[data-activity="ex-rect"] .rn-help').textContent`));
  const box = JSON.parse(await evaluate(`(() => { const e = document.querySelector(".boxlab"), b = [...e.querySelectorAll(".presets button")].find(x => x.textContent === "age * 2");
    for (let i = 0; i < 40; i++) b.click();
    return JSON.stringify({ say: e.querySelector(".say").textContent, last: Number([...e.querySelectorAll(".token")].at(-1).textContent) }); })()`));
  check("lesson: the box rejects a number too big for an int", /doesn't fit/.test(box.say) && box.last > 0 && box.last <= 2147483647, JSON.stringify(box));
  await evaluate(`document.querySelector('[data-activity="ex-fix"] .check').click()`);
  check("lesson: compile errors are explained", await waitFor(`/semicolon/.test(document.querySelector('[data-activity="ex-fix"] .rn-help').textContent)`, 30000));
  await evaluate(`(() => { const st = document.querySelector(".stepper"); for (let i = 0; i < 10; i++) st.querySelector(".next").click(); })()`);
  check("lesson: stepper reaches the end", await evaluate(`document.querySelector(".stepper .sp-console").textContent.includes("b = 5")`));
  check("lesson: no JS errors", errors.length === 0, errors.join(" | "));

  // Present mode: the same lesson as slides, one group of blocks at a time
  const visible = `[...document.querySelectorAll("article > *, article > section > *")].filter(e => e.checkVisibility()).map(e => e.tagName + "." + e.className)`;
  const slide = `document.querySelector(".pv-count").textContent`;
  await evaluate(`scrollTo(0, 0); document.querySelector(".pv-toggle").click()`);
  const pv = JSON.parse(await evaluate(`JSON.stringify({ present: document.body.classList.contains("present"), count: ${slide},
    visible: ${visible}, toc: document.querySelector(".toc").checkVisibility() })`));
  check("present: starts at the cover, page content hidden", pv.present && /^1 \/ \d+$/.test(pv.count) && !pv.toc &&
    pv.visible.some(v => v.includes("hero")) && !pv.visible.some(v => v.startsWith("SECTION")), JSON.stringify(pv));
  await evaluate(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }))`);
  check("present: → goes to the next slide", (await evaluate(slide)).startsWith("2 /"));
  await evaluate(`(() => { const s = document.querySelector(".pv-sec"); s.selectedIndex = 3; s.dispatchEvent(new Event("change")); })()`);
  check("present: the section menu jumps to a section", await evaluate(`document.querySelector(".pv-crumb").hidden &&
    ${visible}.filter(v => v.startsWith("H2")).length === 1 && document.querySelector("#memory").checkVisibility()`));
  check("present: interactive blocks get a slide of their own", await evaluate(`(() => {
    for (let i = 0; i < 80; i++) { document.querySelector(".pv-next").click(); if (document.querySelector('[data-activity="step-copy"]').checkVisibility()) break; }
    return document.querySelectorAll(".stepper, .exercise, .quiz, .runnable:not(.exercise .runnable)").length > 0 &&
      [...document.querySelectorAll("article .stepper, article .exercise, article .quiz")].filter(e => e.checkVisibility()).length === 1; })()`));
  // A callout that comments on a code cell shares its slide, visible from the start
  const notice = `document.querySelector("#constants ~ .callout.key")`;
  await evaluate(`(() => { const s = document.querySelector(".pv-sec"); s.selectedIndex = 9; s.dispatchEvent(new Event("change"));
    for (let i = 0; i < 5 && !document.querySelector('.runnable[data-id="const"]').checkVisibility(); i++) document.querySelector(".pv-next").click(); })()`);
  check("present: a follow-up callout shares the code cell's slide", await evaluate(`${notice}.checkVisibility()`));
  await evaluate(`document.querySelector(".pv-toggle").click()`);
  check("present: read mode shows the whole page again", await evaluate(`!document.body.classList.contains("present") &&
    document.querySelectorAll("article > section").length === [...document.querySelectorAll("article > section")].filter(e => e.checkVisibility()).length`));
  check("present: no JS errors", errors.length === 0, errors.join(" | "));

  // Home counts only the activities that still exist
  const saved = `JSON.parse(localStorage.getItem("course.progress.01-variables"))`;
  await evaluate(`(() => { const p = ${saved}; for (let i = 0; i < 40; i++) p.done["removed-" + i] = 1; localStorage.setItem("course.progress.01-variables", JSON.stringify(p)); })()`);
  await open("/lessons/01-variables.html");
  const now = JSON.parse(await evaluate(`JSON.stringify(${saved})`));
  await open("/");
  const state = await evaluate(`document.querySelector('a.mod[href*="01-variables"] .state').textContent`);
  check("home: activities removed from a lesson don't count", now.count > 0 && now.count < now.total && state === `${now.count} of ${now.total} activities`, state + JSON.stringify(now));

  // Lesson 2
  await open("/lessons/01-variables.html");
  await evaluate(`document.querySelector(".next-lesson a").click()`); await sleep(1500);
  check("lesson 2: opens from the end of lesson 1", await evaluate(`document.body.dataset.lesson === "02-operators" && document.querySelectorAll(".toc li").length === 12`));
  check("lesson 2: every component rendered", await evaluate(`["runnable:.rn-head", "stepper:.sp-body", "quiz:.fb", "boxlab:.token", "anatomy:.part", "exercise:.ex-tag", "ide-ex:.ih-steps"]
    .every(p => { const [c, inner] = p.split(":"), all = [...document.querySelectorAll("." + c)]; return all.length > 0 && all.every(e => e.querySelector(inner)); })`));
  const limit = `document.querySelector('[data-activity="boxlab-limit"]')`;
  await evaluate(`[...${limit}.querySelectorAll(".presets button")].find(b => b.textContent === "big + 1").click()`);
  check("lesson 2: the largest int plus 1 is rejected, not wrapped around", await evaluate(`/doesn't fit/.test(${limit}.querySelector(".say").textContent) && ${limit}.querySelector(".hist").textContent.endsWith(": 2147483647")`));
  check("lesson 2: an overflow in a middle step is rejected too", await evaluate(`(() => { const e = ${limit}, i = e.querySelector("input");
    return ["big + 1 - 1", "0.0 / 0.0", "big / 0.0"].every(x => { i.value = x; e.querySelector(".btn").click(); return e.querySelector(".say").classList.contains("bad"); }) &&
      e.querySelector(".hist").textContent.endsWith(": 2147483647"); })()`));
  const l2 = `document.querySelector('[data-activity="ex-average"]')`;
  const l2code = code => evaluate(`(() => { const ta = ${l2}.querySelector("textarea"); ta.value = ta.value.replace(/double average = .*;/, ${JSON.stringify("double average = ")} + ${JSON.stringify(code)} + ";"); ta.dispatchEvent(new Event("input")); ${l2}.querySelector(".check").click(); })()`);
  await l2code("sum % 2.0");
  check("lesson 2: % with a double is explained", await waitFor(`/only for whole numbers/.test(${l2}.querySelector(".rn-help").textContent)`, 90000), await evaluate(`${l2}.querySelector(".rn-help").textContent`));
  await l2code("static_cast<double>(sum) / count");
  check("lesson 2: static_cast passes the average exercise", await waitFor(`${l2}.classList.contains("done")`, 60000), await evaluate(`${l2}.querySelector(".rn-help").textContent`));
  await evaluate(`scrollTo(0, 0); document.querySelector(".pv-toggle").click()`);
  check("lesson 2: works as slides", await evaluate(`(() => { const n = +document.querySelector(".pv-count").textContent.split("/")[1];
    for (let i = 1; i < n; i++) document.querySelector(".pv-next").click(); return n > 30 && document.querySelector(".next-lesson").checkVisibility(); })()`));
  await evaluate(`document.querySelector(".pv-toggle").click()`);
  check("lesson 2: no JS errors", errors.length === 0, errors.join(" | "));

  // Phones: nothing sticks out sideways
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
  for (const path of ["/", "/lessons/00-first-program.html", "/lessons/01-variables.html", "/lessons/02-operators.html"]) {
    await open(path);
    const w = await evaluate(`document.documentElement.scrollWidth`);
    check(`phone: ${path} fits in 390 px`, w <= 390, `${w} px`);
    const cut = await evaluate(`[...document.querySelectorAll(".rn-head")].filter(e => e.scrollWidth > e.clientWidth).length`);
    check(`phone: ${path} shows every button of its code cells`, cut === 0, `${cut} cut off`);
  }
  await send("Emulation.clearDeviceMetricsOverride");

  // Playground
  await open("/playground/");
  await evaluate(`document.getElementById("run").click()`);
  check("playground: runs code", await waitFor(`document.getElementById("output").textContent.includes("Hello, world!")`, 90000));
  check("playground: no JS errors", errors.length === 0, errors.join(" | "));
  ws.close();
} catch (e) {
  check("smoke test ran", false, e.message);
} finally {
  chrome.kill(); server.kill();
  await sleep(300);
  rmSync(profile, { recursive: true, force: true });
}
console.log(failures ? `\n${failures} check(s) failed` : "\nAll checks passed");
process.exit(failures ? 1 : 0);
