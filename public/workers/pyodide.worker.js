/* Classic Web Worker for Pyodide preloading and sandboxed Python test execution */
let pyodide = null;
let loadPromise = null;

async function ensurePyodide() {
  if (pyodide) return pyodide;
  if (!loadPromise) {
    loadPromise = (async () => {
      importScripts("https://cdn.jsdelivr.net/pyodide/v0.27.5/full/pyodide.js");
      pyodide = await loadPyodide({
        indexURL: "https://cdn.jsdelivr.net/pyodide/v0.27.5/full/",
      });
      return pyodide;
    })();
  }
  return loadPromise;
}

self.onmessage = async (event) => {
  const { id, type, code, asserts } = event.data || {};
  if (type === "preload") {
    try {
      self.postMessage({ id, type: "status", status: "loading" });
      await ensurePyodide();
      self.postMessage({ id, type: "status", status: "ready" });
    } catch (err) {
      loadPromise = null;
      self.postMessage({
        id,
        type: "status",
        status: "error",
        error: err instanceof Error ? err.message : String(err),
      });
    }
    return;
  }

  if (type === "run") {
    try {
      const py = await ensurePyodide();
      self.postMessage({ id, type: "running" });
      await py.runPythonAsync(`
import sys, io
_dayone_stdout = io.StringIO()
sys.stdout = _dayone_stdout
`);
      await py.runPythonAsync(String(code || ""));
      const results = [];
      const assertList = Array.isArray(asserts) ? asserts : [];
      for (let i = 0; i < assertList.length; i++) {
        const stmt = assertList[i];
        try {
          await py.runPythonAsync(stmt);
          results.push({ name: `Test ${i + 1}`, passed: true, message: "Passed" });
        } catch (testErr) {
          results.push({
            name: `Test ${i + 1}`,
            passed: false,
            message: testErr instanceof Error ? testErr.message : String(testErr),
          });
        }
      }
      const stdout = await py.runPythonAsync("_dayone_stdout.getvalue()");
      self.postMessage({
        id,
        type: "result",
        stdout: String(stdout || ""),
        results,
      });
    } catch (err) {
      self.postMessage({
        id,
        type: "result",
        stdout: "",
        results: [],
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }
};
