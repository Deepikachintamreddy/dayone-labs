import vm from "node:vm";
import { JSDOM } from "jsdom";
import initSqlJs from "sql.js";
import { loadPyodide, type PyodideInterface } from "pyodide";
import { TICKETS } from "../lib/data";
import type {
  HtmlHiddenTests,
  JsHiddenTests,
  PythonHiddenTests,
  SqlHiddenTests,
  Ticket,
  WrittenHiddenTests,
} from "../lib/types";

let pyodideInstance: PyodideInterface | null = null;

async function getPyodide(): Promise<PyodideInterface> {
  if (!pyodideInstance) {
    pyodideInstance = await loadPyodide();
  }
  return pyodideInstance;
}

async function runPythonTicket(ticket: Ticket, tests: PythonHiddenTests): Promise<void> {
  const pyodide = await getPyodide();
  const script = `${ticket.referenceSolution}\n\n${tests.asserts.join("\n")}\n`;
  await pyodide.runPythonAsync(script);
}

async function runSqlTicket(
  SQL: Awaited<ReturnType<typeof initSqlJs>>,
  ticket: Ticket,
  tests: SqlHiddenTests
): Promise<void> {
  const db = new SQL.Database();
  try {
    db.run(tests.schemaSql);
    db.run(tests.seedSql);
    const res = db.exec(ticket.referenceSolution);
    if (res.length === 0) {
      throw new Error("Query returned no result sets");
    }
    const last = res[res.length - 1]!;
    const actualCols = last.columns;
    if (JSON.stringify(actualCols) !== JSON.stringify(tests.expectedColumns)) {
      throw new Error(
        `Column mismatch: expected ${JSON.stringify(tests.expectedColumns)}, got ${JSON.stringify(actualCols)}`
      );
    }
    const normalize = (rows: unknown[][]) =>
      rows.map((r) => JSON.stringify(r));
    const actualNorm = normalize(last.values);
    const expectedNorm = normalize(tests.expectedRows);

    if (tests.ordered) {
      if (JSON.stringify(actualNorm) !== JSON.stringify(expectedNorm)) {
        throw new Error(
          `Ordered row mismatch:\nExpected: ${JSON.stringify(tests.expectedRows)}\nActual: ${JSON.stringify(last.values)}`
        );
      }
    } else {
      const aSorted = [...actualNorm].sort();
      const eSorted = [...expectedNorm].sort();
      if (JSON.stringify(aSorted) !== JSON.stringify(eSorted)) {
        throw new Error(
          `Row mismatch:\nExpected: ${JSON.stringify(tests.expectedRows)}\nActual: ${JSON.stringify(last.values)}`
        );
      }
    }
  } finally {
    db.close();
  }
}

async function runJsTicket(ticket: Ticket, tests: JsHiddenTests): Promise<void> {
  const context = vm.createContext({
    Promise,
    Math,
    JSON,
    Array,
    Object,
    String,
    Number,
    Boolean,
  });
  const fnExpr = `${ticket.referenceSolution}\n;${tests.functionName};`;
  const fn = vm.runInContext(fnExpr, context) as (...args: unknown[]) => unknown;
  if (typeof fn !== "function") {
    throw new Error(`Function ${tests.functionName} not defined`);
  }
  for (const tc of tests.cases) {
    const actual = await Promise.resolve(fn(...tc.args));
    if (JSON.stringify(actual) !== JSON.stringify(tc.expected)) {
      throw new Error(
        `Case "${tc.name}" failed: expected ${JSON.stringify(tc.expected)}, got ${JSON.stringify(actual)}`
      );
    }
  }
}

function runHtmlTicket(ticket: Ticket, tests: HtmlHiddenTests): void {
  const dom = new JSDOM(`<!DOCTYPE html><html><head></head><body>${ticket.referenceSolution}</body></html>`);
  const doc = dom.window.document;

  for (const chk of tests.checks) {
    const nodes = doc.querySelectorAll(chk.selector);
    if (chk.check === "exists") {
      if (nodes.length === 0) {
        throw new Error(`Check "${chk.name}": selector ${chk.selector} not found`);
      }
    } else if (chk.check === "count_min") {
      const min = Number(chk.value ?? 1);
      if (nodes.length < min) {
        throw new Error(`Check "${chk.name}": expected >= ${min} matches, got ${nodes.length}`);
      }
    } else if (chk.check === "text_includes") {
      const el = nodes[0];
      const txt = el?.textContent ?? "";
      if (!el || !txt.toLowerCase().includes(String(chk.value ?? "").toLowerCase())) {
        throw new Error(`Check "${chk.name}": text "${txt}" does not include "${chk.value}"`);
      }
    } else if (chk.check === "has_class") {
      const el = nodes[0];
      if (!el || !el.classList.contains(String(chk.value ?? ""))) {
        throw new Error(`Check "${chk.name}": missing class ${chk.value}`);
      }
    } else if (chk.check === "attr_equals") {
      const el = nodes[0];
      const val = el?.getAttribute(chk.attr ?? "");
      if (!el || val !== String(chk.value ?? "")) {
        throw new Error(`Check "${chk.name}": attr ${chk.attr}="${val}", expected "${chk.value}"`);
      }
    } else if (chk.check === "style_equals") {
      const el = nodes[0];
      if (!el) throw new Error(`Check "${chk.name}": element not found`);
      const computed = dom.window.getComputedStyle(el);
      const prop = chk.styleProp ?? "";
      const actualVal = (computed as unknown as Record<string, string>)[prop];
      if (actualVal !== String(chk.value ?? "")) {
        throw new Error(
          `Check "${chk.name}": computed style ${prop}="${actualVal}", expected "${chk.value}"`
        );
      }
    }
  }
}

function runWrittenTicket(ticket: Ticket, tests: WrittenHiddenTests): void {
  const words = ticket.referenceSolution.trim().split(/\s+/).filter(Boolean).length;
  if (words < tests.minWords) {
    throw new Error(`Word count ${words} < minWords ${tests.minWords}`);
  }
  const lower = ticket.referenceSolution.toLowerCase();
  for (const kw of tests.requiredKeywords) {
    if (!lower.includes(kw.toLowerCase())) {
      throw new Error(`Reference solution missing keyword "${kw}"`);
    }
  }
}

async function main() {
  console.log(`Running reference solution checks for ${TICKETS.length} tickets...`);
  const SQL = await initSqlJs();
  let passed = 0;
  let failed = 0;

  for (const ticket of TICKETS) {
    try {
      const ht = ticket.hiddenTests;
      if (ht.kind === "python") {
        await runPythonTicket(ticket, ht);
      } else if (ht.kind === "sql") {
        await runSqlTicket(SQL, ticket, ht);
      } else if (ht.kind === "javascript") {
        await runJsTicket(ticket, ht);
      } else if (ht.kind === "html") {
        runHtmlTicket(ticket, ht);
      } else {
        runWrittenTicket(ticket, ht);
      }
      passed++;
      console.log(`  PASS ${ticket.id} (${ticket.type}): ${ticket.title}`);
    } catch (err) {
      failed++;
      console.error(
        `  FAIL ${ticket.id} (${ticket.type}): ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }

  console.log(`\nTicket verification complete: ${passed} passed, ${failed} failed (total ${TICKETS.length}).`);
  if (failed > 0 || TICKETS.length < 44) {
    process.exit(1);
  }
}

main();
