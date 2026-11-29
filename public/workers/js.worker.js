/* Sandboxed JS Web Worker — no DOM, no network */
try {
  self.fetch = undefined;
  self.XMLHttpRequest = undefined;
  self.WebSocket = undefined;
  self.importScripts = undefined;
} catch {
  // Ignore read-only properties in strict browsers
}

self.onmessage = async (event) => {
  const { id, code, functionName, cases } = event.data || {};
  const logs = [];
  const consoleProxy = {
    log: (...args) => logs.push(args.map((a) => String(a)).join(" ")),
    warn: (...args) => logs.push(args.map((a) => String(a)).join(" ")),
    error: (...args) => logs.push(args.map((a) => String(a)).join(" ")),
  };

  try {
    const wrapped = new Function(
      "console",
      `"use strict";\n${String(code || "")}\nreturn typeof ${functionName} !== "undefined" ? ${functionName} : undefined;`
    );
    const fn = wrapped(consoleProxy);
    if (typeof fn !== "function") {
      self.postMessage({
        id,
        passed: 0,
        total: Array.isArray(cases) ? cases.length : 0,
        results: [],
        stdout: logs.join("\n"),
        error: `Function "${functionName}" is not defined.`,
      });
      return;
    }

    const results = [];
    const list = Array.isArray(cases) ? cases : [];
    for (const tc of list) {
      try {
        const clonedArgs = JSON.parse(JSON.stringify(tc.args || []));
        const actual = await Promise.resolve(fn(...clonedArgs));
        const ok = JSON.stringify(actual) === JSON.stringify(tc.expected);
        results.push({
          name: tc.name || "Test",
          passed: ok,
          message: ok
            ? "Passed"
            : `Expected ${JSON.stringify(tc.expected)}, got ${JSON.stringify(actual)}`,
        });
      } catch (caseErr) {
        results.push({
          name: tc.name || "Test",
          passed: false,
          message: caseErr instanceof Error ? caseErr.message : String(caseErr),
        });
      }
    }

    const passed = results.filter((r) => r.passed).length;
    self.postMessage({
      id,
      passed,
      total: results.length,
      results,
      stdout: logs.join("\n"),
    });
  } catch (err) {
    self.postMessage({
      id,
      passed: 0,
      total: Array.isArray(cases) ? cases.length : 0,
      results: [],
      stdout: logs.join("\n"),
      error: err instanceof Error ? err.message : String(err),
    });
  }
};
