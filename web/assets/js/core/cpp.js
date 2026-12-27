/* C++ toolchain that runs entirely in the browser (and in Node, for tests): clang/LLVM compiled to
   WebAssembly (YoWASP) turns main.cpp into a WASI program, and a small WASI shim runs it.
   The files live in web/vendor/ (downloaded by `python3 -m server.vendor`, not checked into git).
   In the page, use core/api.js: it runs this module in workers so a slow program never freezes the page. */
import { WASI, File, OpenFile, ConsoleStdout } from "../../../vendor/wasi-shim/index.js";

const STANDARDS = ["c++11", "c++14", "c++17", "c++20", "c++23"];

/* -fno-exceptions: the WebAssembly C++ library has no exception support, and without the flag even
   std::string and std::vector fail to link. Exceptions are outside the course anyway. */
const flags = std => [`-std=${STANDARDS.includes(std) ? std : "c++17"}`, "-O0", "-Wall", "-Wextra",
  "-fno-exceptions", "-fno-color-diagnostics"];

// Loaded on first use, so a worker that only runs programs never parses the compiler's 250 KB of glue code.
let clang;
const runClang = async (...args) => (clang ??= (await import("../../../vendor/clang/bundle.js")).runClang)(...args);

/** Downloads and prepares the compiler; onProgress(done, total) reports the download. */
async function prepare(onProgress) {
  await runClang(null, {}, { fetchProgress: ({ doneLength, totalLength }) => onProgress?.(doneLength, totalLength) });
}

/** Compiles code as main.cpp. Resolves {ok, output (compiler messages), wasm (Uint8Array, when ok)}. */
async function compile(code, std = "c++17") {
  const dec = new TextDecoder();
  let output = "";
  const sink = bytes => { if (bytes) output += dec.decode(bytes, { stream: true }); };
  try {
    const files = await runClang(["clang++", ...flags(std), "main.cpp", "-o", "main.wasm"],
      { "main.cpp": code }, { stdout: sink, stderr: sink });
    return { ok: true, output, wasm: files["main.wasm"] };
  } catch (e) {
    if (e?.code === undefined) throw e;            // not a compiler exit status: a real failure
    return { ok: false, output: output || String(e.message) };
  }
}

/* What a WebAssembly trap means, in the words a student would understand. */
const TRAPS = [
  [/divide by zero|division by zero/i, "integer division by zero"],
  [/remainder by zero/i, "integer remainder (%) by zero"],
  [/unreachable/i, "the program was aborted"],
  [/out of bounds|memory access/i, "the program used memory it doesn't own (an index outside an array, or a bad pointer?)"],
  [/call stack|stack size|too much recursion/i, "stack overflow (a function that calls itself forever?)"],
  [/integer overflow|float unrepresentable/i, "a number too big to convert to an integer"],
];

/**
 * Runs a compiled program. stdin is the text typed beforehand; onOut(stream, text) receives output as it
 * is printed (stream 1 = stdout, 2 = stderr). Returns the exit code; a crash returns -1 after printing why.
 */
async function execute(wasm, stdin, onOut) {
  const decoders = [null, new TextDecoder(), new TextDecoder()];
  const out = stream => new ConsoleStdout(bytes => onOut(stream, decoders[stream].decode(bytes, { stream: true })));
  const wasi = new WASI(["main"], [], [new OpenFile(new File(new TextEncoder().encode(stdin || ""))), out(1), out(2)]);
  try {
    const { instance } = await WebAssembly.instantiate(wasm, { wasi_snapshot_preview1: wasi.wasiImport });
    return wasi.start(instance);
  } catch (e) {
    if (!(e instanceof WebAssembly.RuntimeError || e instanceof RangeError)) throw e;
    const why = TRAPS.find(([re]) => re.test(e.message))?.[1] || e.message;
    onOut(2, `\n💥 Runtime error: ${why}.\n`);
    return -1;
  }
}

export { prepare, compile, execute, flags };
