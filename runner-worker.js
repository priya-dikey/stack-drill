// Web Worker: runs user Python (and SQL through Python's sqlite3) in Pyodide, off the main thread.
// The page terminates and recreates this worker if a run takes too long (for example, an infinite loop).
const DEFAULT_BASE = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/";

const HARNESS = String.raw`
import json, copy, io, contextlib, traceback

def _norm(v):
    return json.loads(json.dumps(v, default=repr))

def run_py(user_code, spec_json):
    spec = json.loads(spec_json)
    ns = {"__name__": "solution"}
    out = io.StringIO()
    try:
        with contextlib.redirect_stdout(out):
            exec(compile(user_code, "solution.py", "exec"), ns)
    except Exception:
        return json.dumps({"error": traceback.format_exc(limit=0).strip()[-800:]})
    fn = ns.get(spec["fn"])
    if not callable(fn):
        return json.dumps({"error": "Define a function named " + spec["fn"] + "."})
    results = []
    for args, expected in spec["tests"]:
        try:
            with contextlib.redirect_stdout(out):
                got = fn(*copy.deepcopy(args))
            got = _norm(got)
            results.append({"ok": got == expected, "got": json.dumps(got)[:300]})
        except Exception as e:
            results.append({"ok": False, "err": (type(e).__name__ + ": " + str(e))[:300]})
    return json.dumps({"results": results, "stdout": out.getvalue()[-1500:]})

def _rows(rows):
    norm = []
    for r in rows:
        row = []
        for v in r:
            if isinstance(v, float):
                v = int(v) if v.is_integer() else round(v, 4)
            row.append(v)
        norm.append(row)
    return norm

def run_sql(query, spec_json):
    import sqlite3
    spec = json.loads(spec_json)
    results = []
    for t in spec["tests"]:
        con = sqlite3.connect(":memory:")
        try:
            con.executescript(spec["schema"] + "\n" + t["data"])
            cur = con.execute(query)
            got = _rows(cur.fetchall())
            exp = _rows(t["expected"])
            if spec.get("ordered"):
                ok = got == exp
            else:
                key = lambda r: json.dumps(r)
                ok = sorted(got, key=key) == sorted(exp, key=key)
            results.append({"ok": ok, "got": json.dumps(got)[:300]})
        except Exception as e:
            results.append({"ok": False, "err": (type(e).__name__ + ": " + str(e))[:300]})
        finally:
            con.close()
    return json.dumps({"results": results, "stdout": ""})
`;

let pyodide = null;
let sqliteLoaded = false;

async function ensure(needSql, base) {
  if (!pyodide) {
    const url = base || DEFAULT_BASE;
    importScripts(url + "pyodide.js");
    pyodide = await loadPyodide({ indexURL: url });
    pyodide.runPython(HARNESS);
  }
  if (needSql && !sqliteLoaded) {
    await pyodide.loadPackage("sqlite3");
    sqliteLoaded = true;
  }
}

self.onmessage = async (ev) => {
  const { id, kind, code, spec, base } = ev.data;
  try {
    if (kind === "warm") { await ensure(false, base); self.postMessage({ id, ready: true }); return; }
    await ensure(kind === "sql", base);
    const fn = pyodide.globals.get(kind === "sql" ? "run_sql" : "run_py");
    const out = fn(code, JSON.stringify(spec));
    fn.destroy();
    self.postMessage({ id, result: JSON.parse(out) });
  } catch (err) {
    self.postMessage({ id, fatal: String(err && err.message || err).slice(0, 600) });
  }
};
