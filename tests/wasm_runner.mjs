// Runs C++ with the course's in-browser toolchain (web/assets/js/core/cpp.js) under Node, for tests/wasm.py.
// Protocol: one JSON request per line on stdin {code, stdin, std}; one JSON result per line on stdout,
// shaped like api.js runCode(): {stage, ok, compile_output, stdout, stderr, exit_code, timeout}.
import { Worker, isMainThread, parentPort } from "node:worker_threads";
import { createInterface } from "node:readline";

const CPP = new URL("../web/assets/js/core/cpp.js", import.meta.url);
const RUN_SECONDS = 5;

if (!isMainThread) {
  // Worker: runs one program and reports its output and exit code.
  const { execute } = await import(CPP);
  parentPort.once("message", async ({ wasm, stdin }) => {
    const out = ["", "", ""];
    const exit_code = await execute(wasm, stdin, (stream, text) => { out[stream] += text; });
    parentPort.postMessage({ stdout: out[1], stderr: out[2], exit_code });
  });
} else {
  console.log = console.error;          // stdout carries only the JSON results
  const { prepare, compile } = await import(CPP);
  await prepare();
  const cache = new Map();
  const run = (wasm, stdin) => new Promise(resolve => {
    const w = new Worker(new URL(import.meta.url));
    const timer = setTimeout(() => { w.terminate(); resolve({ stdout: "", stderr: "", exit_code: null, timeout: true }); }, RUN_SECONDS * 1000);
    w.once("message", r => { clearTimeout(timer); w.terminate(); resolve({ ...r, timeout: false }); });
    w.once("error", e => { clearTimeout(timer); resolve({ stdout: "", stderr: String(e), exit_code: -1, timeout: false }); });
    w.postMessage({ wasm, stdin });
  });
  const queue = [];
  let busy = false;
  async function next() {
    if (busy || !queue.length) return;
    busy = true;
    const { code, stdin = "", std = "c++17" } = JSON.parse(queue.shift());
    const key = std + "\n" + code;
    if (!cache.has(key)) cache.set(key, await compile(code, std));
    const c = cache.get(key);
    let result;
    if (!c.ok) result = { stage: "compile", ok: false, compile_output: c.output };
    else {
      const r = await run(c.wasm, stdin);
      result = { stage: "run", ok: r.exit_code === 0 && !r.timeout, compile_output: c.output, ...r };
    }
    process.stdout.write(JSON.stringify(result) + "\n");
    busy = false;
    next();
  }
  createInterface({ input: process.stdin }).on("line", line => { queue.push(line); next(); });
}
