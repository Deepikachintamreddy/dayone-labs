"use client";

import type { JsHiddenTests, RunnerResult } from "@/lib/types";

export async function runJsTicket(
  code: string,
  tests: JsHiddenTests,
  timeoutMs = 4000
): Promise<RunnerResult> {
  if (typeof Worker === "undefined") {
    return {
      passed: 0,
      total: tests.cases.length,
      results: [],
      stdout: "",
      error: "Web Workers are not supported in this browser.",
    };
  }

  return new Promise((resolve) => {
    const worker = new Worker("/workers/js.worker.js");
    const runId = `js_${Date.now()}`;
    let settled = false;

    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      worker.terminate();
      resolve({
        passed: 0,
        total: tests.cases.length,
        results: tests.cases.map((c) => ({
          name: c.name,
          passed: false,
          message: "Execution timed out (possible infinite loop)",
        })),
        stdout: "",
        error: "JavaScript execution timed out after 4 seconds.",
      });
    }, timeoutMs);

    worker.onmessage = (event) => {
      const data = event.data as RunnerResult & { id?: string };
      if (data.id !== runId || settled) return;
      settled = true;
      window.clearTimeout(timer);
      worker.terminate();
      resolve({
        passed: data.passed,
        total: data.total,
        results: data.results,
        stdout: data.stdout || "",
        error: data.error,
      });
    };

    worker.onerror = (err) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      worker.terminate();
      resolve({
        passed: 0,
        total: tests.cases.length,
        results: [],
        stdout: "",
        error: err.message || "JavaScript worker error.",
      });
    };

    worker.postMessage({
      id: runId,
      code,
      functionName: tests.functionName,
      cases: tests.cases,
    });
  });
}
