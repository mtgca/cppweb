/* Client for the local server API (POST /api/run, GET /api/info). */

/* ---------------------------------------------------------------------------
   Talking to the local server (server/)
   ------------------------------------------------------------------------- */
class ServerError extends Error {}

async function runCode(code, stdin) {
  if (location.protocol === "file:") throw new ServerError("file");
  let res;
  try {
    res = await fetch("/api/run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, stdin, std: "c++17" }),
    });
  } catch (e) { throw new ServerError(String(e)); }
  const r = await res.json().catch(() => ({ error: "Invalid response from the server" }));
  if (r.error) throw new ServerError(r.error);
  return r;
}

const SERVER_HELP = `<p><b>The code could not run</b> because the local server is not running.</p>
<p>In a terminal, inside the project folder, type <code>python3 -m server</code> and open
<a href="http://localhost:8000/">http://localhost:8000/</a>.</p>`;

/** Resolves true when the local server answers. */
async function serverAvailable() {
  if (location.protocol === "file:") return false;
  try { return (await fetch("/api/info")).ok; } catch { return false; }
}

export { ServerError, runCode, serverAvailable, SERVER_HELP };
