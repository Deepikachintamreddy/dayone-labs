"use client";

import type { PythonHiddenTests, RunnerResult, TestCaseResult } from "@/lib/types";
import {
  getPyodideWorker,
  preloadPyodide,
  resetPyodideWorker,
} from "./pyodidePreload";

export async function runPythonTicket(
  code: string,
  tests: PythonHiddenTests,
  execTimeoutMs = 5000,
  loadTimeoutMs = 25000
): Promise<RunnerResult> {
  const worker = getPyodideWorker();
  if (!worker) {
    return {
      passed: 0,
      total: tests.asserts.length,
      results: [],
      stdout: "",
      error: "Python Web Worker is unavailable in this environment.",
    };
  }

  return new Promise((resolve) => {
    const runId = `py_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    let settled = false;
    let execTimer: number | undefined;

    const fail = (message: string, terminateWorker = false) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(loadTimer);
      if (execTimer !== undefined) window.clearTimeout(execTimer);
      worker.removeEventListener("message", onMessage);
      if (terminateWorker) {
        resetPyodideWorker();
      }
      resolve({
        passed: 0,
        total: tests.asserts.length,
        results: tests.asserts.map((_, i) => ({
          name: `Test ${i + 1}`,
          passed: false,
          message,
        })),
        stdout: "",
        error: message,
      });
    };

    const loadTimer = window.setTimeout(() => {
      fail(
        "Pyodide took too long to load. Check your network or click Retry in Settings.",
        false
      );
    }, loadTimeoutMs);

    const onMessage = (event: MessageEvent) => {
      const data = event.data as {
        id?: string;
        type?: string;
        status?: string;
        stdout?: string;
        results?: TestCaseResult[];
        error?: string;
      };

      if (data?.type === "status" && data.status === "error") {
        fail(
          data.error ||
            "Pyodide failed to load (network blocked). SQL, JavaScript, and HTML tickets still work!",
          false
        );
        return;
      }

      if (data?.type === "running" && data.id === runId) {
        window.clearTimeout(loadTimer);
        execTimer = window.setTimeout(() => {
          fail("Python execution timed out after 5 seconds (possible infinite loop).", true);
        }, execTimeoutMs);
        return;
      }

      if (data?.type === "result" && data.id === runId) {
        if (settled) return;
        settled = true;
        window.clearTimeout(loadTimer);
        if (execTimer !== undefined) window.clearTimeout(execTimer);
        worker.removeEventListener("message", onMessage);
        const results = data.results ?? [];
        const passed = results.filter((r) => r.passed).length;
        resolve({
          passed,
          total: tests.asserts.length,
          results,
          stdout: data.stdout ?? "",
          error: data.error,
        });
      }
    };

    worker.addEventListener("message", onMessage);
    preloadPyodide(false);
    worker.postMessage({
      id: runId,
      type: "run",
      code,
      asserts: tests.asserts,
    });
  });
}
