import type { Ticket } from "@/lib/types";

/**
 * Extracts exact function, class, table, column, and HTML selector identifiers
 * from a ticket that must remain verbatim in any AI-adapted ticket brief.
 */
export function extractRequiredIdentifiers(ticket: Ticket): string[] {
  const ids = new Set<string>();
  const ht = ticket.hiddenTests;

  if (ht.kind === "python") {
    const fnMatches = ticket.starterCode.matchAll(/def\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*\(/g);
    for (const m of fnMatches) {
      if (m[1]) ids.add(m[1]);
    }
    const clsMatches = ticket.starterCode.matchAll(/class\s+([a-zA-Z_][a-zA-Z0-9_]*)/g);
    for (const m of clsMatches) {
      if (m[1]) ids.add(m[1]);
    }
  } else if (ht.kind === "javascript") {
    ids.add(ht.functionName);
  } else if (ht.kind === "sql") {
    const tblMatches = ht.schemaSql.matchAll(/CREATE\s+TABLE\s+([a-zA-Z_][a-zA-Z0-9_]*)/gi);
    for (const m of tblMatches) {
      if (m[1]) ids.add(m[1]);
    }
    for (const col of ht.expectedColumns) {
      ids.add(col);
    }
  } else if (ht.kind === "html") {
    for (const chk of ht.checks) {
      const classOrId = chk.selector.matchAll(/[.#]([a-zA-Z_-][a-zA-Z0-9_-]*)/g);
      for (const m of classOrId) {
        if (m[1]) ids.add(m[1]);
      }
    }
  }

  return Array.from(ids).filter((id) => ticket.context.includes(id));
}
