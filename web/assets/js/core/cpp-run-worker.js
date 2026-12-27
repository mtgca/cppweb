/* Worker that runs one compiled program, so the page can stop it (worker.terminate) when it takes too long.
   In:  {wasm, stdin}
   Out: {type: "out", stream, text} (batched) … then {type: "done", exit_code} */
import { execute } from "./cpp.js";

const pending = ["", "", ""];
let last = 0;
function flush() {
  for (const s of [1, 2]) if (pending[s]) { self.postMessage({ type: "out", stream: s, text: pending[s] }); pending[s] = ""; }
  last = performance.now();
}

self.onmessage = async ({ data: { wasm, stdin } }) => {
  let code;
  try {
    // The program runs synchronously; batching output keeps a print-heavy loop from flooding the page.
    code = await execute(wasm, stdin, (stream, text) => {
      pending[stream] += text;
      if (pending[stream].length > 4096 || performance.now() - last > 50) flush();
    });
  } catch (e) {
    pending[2] += `\n${e?.message || e}\n`; code = -1;
  }
  flush();
  self.postMessage({ type: "done", exit_code: code });
};
