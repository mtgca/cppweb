/* Compiles and runs C++ in the browser (see cpp.js), with the same result shape the course always used:
   runCode(code, stdin) → {stage: "compile"|"run", ok, compile_output, stdout, stderr, exit_code, timeout}.
   The compiler lives in a long-lived worker; each program runs in a worker of its own that is
   terminated if it takes too long or prints too much. */

class CompilerError extends Error {}

const RUN_SECONDS = 5;
const MAX_OUTPUT = 64 * 1024;

const COMPILER_HELP = `<p><b>The C++ compiler could not be loaded.</b> Check your internet connection and reload the page.
The first time, the browser downloads the compiler (about 27&nbsp;MB); after that it is kept in the browser's cache.</p>`;

/** Code can run unless the page was opened as a file (workers need http:// or https://). */
const canRunCode = () => location.protocol !== "file:";

/* ---------------------------------------------------------------------------
   The compiler worker
   ------------------------------------------------------------------------- */
let compiler = null, nextId = 0, ready = false, loadPct = 0;
const waiting = new Map();              // id → {resolve, reject}
const listeners = new Set();            // status callbacks of the runs waiting for the compiler

function compilerWorker() {
  if (compiler) return compiler;
  compiler = new Worker(new URL("./cpp-compile-worker.js", import.meta.url), { type: "module" });
  compiler.onmessage = ({ data }) => {
    if (data.type === "progress") {
      loadPct = Math.floor(100 * data.done / (data.total || 1));
      listeners.forEach(fn => fn(loadingText()));
      return;
    }
    const job = waiting.get(data.id); waiting.delete(data.id);
    if (data.error) job.reject(new CompilerError(data.error));
    else { ready = true; job.resolve(data); }
  };
  compiler.onerror = e => {                // e.g. the compiler files could not be downloaded
    e.preventDefault?.();
    compiler.terminate(); compiler = null; ready = false;
    for (const job of waiting.values()) job.reject(new CompilerError(e.message || "worker failed"));
    waiting.clear();
  };
  return compiler;
}

const loadingText = () => `loading the C++ compiler… ${loadPct}%`;

function ask(msg, onStatus) {
  const w = compilerWorker();
  if (!ready && onStatus) { onStatus(loadingText()); listeners.add(onStatus); }
  return new Promise((resolve, reject) => {
    const id = ++nextId;
    waiting.set(id, { resolve, reject });
    w.postMessage({ id, ...msg });
  }).finally(() => listeners.delete(onStatus));
}

/** Starts downloading and preparing the compiler in the background, so the first ▶ Run is quick. */
function prepareCompiler() {
  if (canRunCode() && !compiler && !navigator.connection?.saveData) ask({ type: "prepare" }).catch(() => {});
}

// Recent compilations, so ✓ Check (one run per test) and repeated runs don't compile again.
const cache = new Map();
async function compile(code, std, onStatus) {
  const key = std + "\n" + code;
  if (cache.has(key)) return cache.get(key);
  const r = await ask({ type: "compile", code, std }, onStatus);
  cache.set(key, r);
  if (cache.size > 8) cache.delete(cache.keys().next().value);
  return r;
}

/* ---------------------------------------------------------------------------
   Running a program
   ------------------------------------------------------------------------- */
const newRunner = () => new Worker(new URL("./cpp-run-worker.js", import.meta.url), { type: "module" });
let spare = null;                       // a run worker started ahead of time

function execute(wasm, stdin) {
  const w = spare || newRunner();
  spare = newRunner();
  return new Promise(resolve => {
    let stdout = "", stderr = "", over = false;
    const finish = r => { clearTimeout(timer); w.terminate(); resolve({ stdout, stderr, ...r }); };
    const timer = setTimeout(() => finish({ exit_code: null, timeout: true }), RUN_SECONDS * 1000);
    w.onmessage = ({ data }) => {
      if (data.type === "out") {
        if (data.stream === 2) stderr += data.text;
        else if (stdout.length + data.text.length <= MAX_OUTPUT) stdout += data.text;
        else { stdout += data.text.slice(0, MAX_OUTPUT - stdout.length); over = true; }
        if (over) {
          stderr += "\n✂ The program printed too much and was stopped. Does it have a loop that never ends?\n";
          finish({ exit_code: -1, timeout: false });
        }
      } else finish({ exit_code: data.exit_code, timeout: false });
    };
    w.onerror = e => { stderr += String(e.message || e); finish({ exit_code: -1, timeout: false }); };
    w.postMessage({ wasm, stdin });
  });
}

/**
 * Compiles and runs code. options.onStatus(text) reports progress ("loading the C++ compiler… 40%",
 * "compiling…", "running…"); options.std picks the C++ standard (default c++17).
 * Rejects with CompilerError only if the compiler itself cannot be loaded.
 */
async function runCode(code, stdin = "", { std = "c++17", onStatus } = {}) {
  if (!canRunCode()) throw new CompilerError("file");
  onStatus?.("compiling…");
  const c = await compile(code, std, onStatus);
  if (!c.ok) return { stage: "compile", ok: false, compile_output: c.output };
  onStatus?.("running…");
  const r = await execute(c.wasm, stdin);
  return { stage: "run", ok: r.exit_code === 0 && !r.timeout, compile_output: c.output, ...r };
}

export { CompilerError, runCode, prepareCompiler, canRunCode, COMPILER_HELP, RUN_SECONDS };
