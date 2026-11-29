"use client";

import type { RunnerResult, SqlHiddenTests } from "@/lib/types";

let initPromise: Promise<Awaited<ReturnType<typeof import("sql.js").default>>> | null = null;

async function getSqlEngine() {
  if (!initPromise) {
    initPromise = import("sql.js").then((mod) =>
      mod.default({
        locateFile: () => "/wasm/sql-wasm.wasm",
      })
    );
  }
  return initPromise;
}

export async function runSqlTicket(
  query: string,
  tests: SqlHiddenTests
): Promise<RunnerResult> {
  try {
    const SQL = await getSqlEngine();
    const db = new SQL.Database();
    try {
      db.run(tests.schemaSql);
      db.run(tests.seedSql);
      const res = db.exec(query);
      if (res.length === 0) {
        return {
          passed: 0,
          total: 2,
          results: [
            {
              name: "Query returns rows",
              passed: false,
              message: "Your query did not return any result set.",
            },
            {
              name: "Matches expected output",
              passed: false,
              message: "No rows to compare.",
            },
          ],
          stdout: "",
        };
      }

      const last = res[res.length - 1]!;
      const colsMatch =
        JSON.stringify(last.columns) === JSON.stringify(tests.expectedColumns);

      const normalize = (rows: unknown[][]) =>
        rows.map((r) => JSON.stringify(r));
      const actualNorm = normalize(last.values);
      const expectedNorm = normalize(tests.expectedRows);

      const rowsMatch = tests.ordered
        ? JSON.stringify(actualNorm) === JSON.stringify(expectedNorm)
        : JSON.stringify([...actualNorm].sort()) ===
          JSON.stringify([...expectedNorm].sort());

      const results = [
        {
          name: `Expected columns (${tests.expectedColumns.join(", ")})`,
          passed: colsMatch,
          message: colsMatch
            ? "Columns match"
            : `Expected [${tests.expectedColumns.join(", ")}], got [${last.columns.join(", ")}]`,
        },
        {
          name: `Expected ${tests.expectedRows.length} result rows`,
          passed: rowsMatch,
          message: rowsMatch
            ? "Rows match expected output"
            : `Expected ${JSON.stringify(tests.expectedRows)}, got ${JSON.stringify(last.values)}`,
        },
      ];

      const passed = results.filter((r) => r.passed).length;
      return {
        passed,
        total: results.length,
        results,
        stdout: `Returned ${last.values.length} row(s): ${JSON.stringify(last.values)}`,
      };
    } finally {
      db.close();
    }
  } catch (err) {
    return {
      passed: 0,
      total: 2,
      results: [
        {
          name: "SQL syntax & execution",
          passed: false,
          message: err instanceof Error ? err.message : String(err),
        },
      ],
      stdout: "",
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
