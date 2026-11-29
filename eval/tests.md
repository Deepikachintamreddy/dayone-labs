# DayOne Automated Test & Quality Summary

**Last verified:** 2026-11-29  
**Target URL:** `http://127.0.0.1:3005` (local production build via `next start`)

## Suite Summary

| Check | Command | Measured Result | Scope Covered |
|---|---|---|---|
| TypeScript Strict Check | `npm run typecheck` | **Passed (0 errors)** | All app routes, API handlers, engine, AI layer, and components (`strict: true`, no `any`) |
| Production Next.js Build | `npm run build` | **Passed (38 routes built)** | Static & dynamic App Router pages + API routes cleanly compiled |
| Engine & AI Client Unit Tests | `npm test` (`vitest run`) | **17 / 17 passed (2 files)** | `tests/engine.test.ts` (11): `teamFit`, `gradeTicket`, `skillLevels`, `hireReadiness`, `gaps`, `planSprints`, `groupPhases`, `rewards`, `nextBestAction`; `tests/ai-client.test.ts` (6): JSON validation, retry with error, fallback, Demo Mode gating, 429 retry |
| Ticket Reference & Weakness Tests | `npm run test:tickets` | **49 / 49 reference pass, 34 / 34 starter fail (0 weak)** | Executes all 15 Python (Pyodide), 6 SQL (`sql.js`), 8 JS, 5 HTML/CSS (jsdom), 13 Written, and 2 Design tickets |
| End-to-End Browser Tests | `npx playwright test` | **13 / 13 passed (11 spec files, 0 failed)** | Full flows, Demo Mode, all 4 browser code runners, Example 1-3 specs, 8-step Evaluator Tour, Fast-Forward, blocked-Pyodide fallback, Fast 3G, 390px mobile layout, 0 console errors |
| Synthetic Profile & Guardrail Eval | `npm run eval:ai` | **48 / 48 schema valid, 0 hour violations** | See `eval/report.md` (24 varied synthetic student profiles) |

## Ticket Coverage Breakdown (`data/tickets.json`)

- **Python (`python`):** 15 tickets (tested against real Pyodide WebAssembly in Node & Web Worker in browser)
- **SQL (`sql`):** 6 tickets (tested against real SQLite `sql.js` WebAssembly schema + seed data)
- **JavaScript (`javascript`):** 8 tickets (tested in isolated VM/Web Worker runner)
- **HTML / CSS (`html`):** 5 tickets (tested against real DOM & style assertions in jsdom & sandboxed preview iframe)
- **Written (`written`):** 13 tickets (verified against rubric keywords & word-count checks + Arjun AI review)
- **System / DB Design (`design`):** 2 tickets (verified against architecture rubric checks + Arjun AI review)
- **Total:** **49 tickets** across **9 teams** (`starterCode` verified to fail hidden tests on **34/34** executable code tickets).
