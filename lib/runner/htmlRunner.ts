"use client";

import type { HtmlHiddenTests, RunnerResult, TestCaseResult } from "@/lib/types";

export function buildHtmlSrcDoc(
  userHtml: string,
  tests?: HtmlHiddenTests,
  runId?: string
): string {
  const checksJson = JSON.stringify(tests?.checks ?? []);
  const safeRunId = JSON.stringify(runId ?? "");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline';" />
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; margin: 16px; color: #18181b; }
  </style>
</head>
<body>
${userHtml}
<script>
(function() {
  var runId = ${safeRunId};
  var checks = ${checksJson};
  if (!runId || !checks.length) return;
  var results = [];
  for (var i = 0; i < checks.length; i++) {
    var chk = checks[i];
    try {
      var nodes = document.querySelectorAll(chk.selector);
      var ok = false;
      var msg = "Passed";
      if (chk.check === "exists") {
        ok = nodes.length > 0;
        if (!ok) msg = "Selector " + chk.selector + " not found";
      } else if (chk.check === "count_min") {
        var min = Number(chk.value || 1);
        ok = nodes.length >= min;
        if (!ok) msg = "Expected at least " + min + " matches, got " + nodes.length;
      } else if (chk.check === "text_includes") {
        var el = nodes[0];
        var txt = el ? (el.textContent || "") : "";
        ok = Boolean(el && txt.toLowerCase().indexOf(String(chk.value || "").toLowerCase()) !== -1);
        if (!ok) msg = "Text did not include '" + chk.value + "'";
      } else if (chk.check === "has_class") {
        var el2 = nodes[0];
        ok = Boolean(el2 && el2.classList.contains(String(chk.value || "")));
        if (!ok) msg = "Missing class '" + chk.value + "'";
      } else if (chk.check === "attr_equals") {
        var el3 = nodes[0];
        var actual = el3 ? el3.getAttribute(chk.attr || "") : null;
        ok = Boolean(el3 && actual === String(chk.value || ""));
        if (!ok) msg = "Expected " + chk.attr + "='" + chk.value + "', got '" + actual + "'";
      } else if (chk.check === "style_equals") {
        var el4 = nodes[0];
        if (!el4) {
          ok = false;
          msg = "Element " + chk.selector + " not found";
        } else {
          var cs = window.getComputedStyle(el4);
          var actualStyle = cs[chk.styleProp || ""];
          ok = actualStyle === String(chk.value || "");
          if (!ok) msg = "Expected " + chk.styleProp + "='" + chk.value + "', got '" + actualStyle + "'";
        }
      }
      results.push({ name: chk.name, passed: ok, message: ok ? "Passed" : msg });
    } catch (err) {
      results.push({ name: chk.name, passed: false, message: String(err) });
    }
  }
  window.parent.postMessage({ type: "dayone-html-results", runId: runId, results: results }, "*");
})();
</script>
</body>
</html>`;
}

export async function runHtmlTicket(
  iframe: HTMLIFrameElement,
  userHtml: string,
  tests: HtmlHiddenTests
): Promise<RunnerResult> {
  return new Promise((resolve) => {
    const runId = `html_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    let settled = false;

    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      window.removeEventListener("message", onMessage);
      resolve({
        passed: 0,
        total: tests.checks.length,
        results: [],
        stdout: "",
        error: "HTML preview test runner timed out.",
      });
    }, 4000);

    const onMessage = (event: MessageEvent) => {
      const data = event.data as {
        type?: string;
        runId?: string;
        results?: TestCaseResult[];
      };
      if (data?.type !== "dayone-html-results" || data.runId !== runId || settled) {
        return;
      }
      settled = true;
      window.clearTimeout(timer);
      window.removeEventListener("message", onMessage);
      const results = data.results ?? [];
      resolve({
        passed: results.filter((r) => r.passed).length,
        total: tests.checks.length,
        results,
        stdout: "",
      });
    };

    window.addEventListener("message", onMessage);
    iframe.srcdoc = buildHtmlSrcDoc(userHtml, tests, runId);
  });
}
