/* Worker that keeps the C++ compiler loaded (see cpp.js and api.js).
   In:  {id, type: "prepare"} | {id, type: "compile", code, std}
   Out: {type: "progress", done, total} | {id, ok, output, wasm} | {id, error} */
import { prepare, compile } from "./cpp.js";

let queue = Promise.resolve();   // one job at a time: the compiler is not reentrant
let last = 0;
const progress = (done, total) => {
  const now = Date.now();
  if (done === total || now - last > 100) { last = now; self.postMessage({ type: "progress", done, total }); }
};

self.onmessage = ({ data: { id, type, code, std } }) => {
  queue = queue.then(async () => {
    try {
      await prepare(progress);
      if (type === "prepare") return self.postMessage({ id, ok: true });
      const r = await compile(code, std);
      self.postMessage({ id, ...r }, r.wasm ? [r.wasm.buffer] : []);
    } catch (e) {
      self.postMessage({ id, error: String(e?.message || e) });
    }
  });
};
