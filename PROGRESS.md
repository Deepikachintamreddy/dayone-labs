# DayOne Build Progress

Last updated: Phase 2 (Code runners, Ticket Drawer & Demo Mode)

## Deployment Status
- Deployed URL: **Pending** (waiting for GitHub remote push + Vercel deploy; hosted Demo Mode is ready to run without `GEMINI_API_KEY`).

## Completed Phases
- **Phase 0 (Foundation)**: Engine, 45 skills, 12 roles across 9 teams, 49 live-testable tickets (`49/49` ref pass, `34/34` starter fail), Gemini wrapper, AppShell, Landing Page.
- **Phase 1 (Joining and the workspace)**: 4-step `/join` form, `POST /api/persona/welcome`, `#welcome` sequential persona stream, background Pyodide worker preload, `/wasm/sql-wasm.wasm` check in `/settings`.
- **Demo Mode (Pre-Phase 2)**:
  - When `GEMINI_API_KEY` is missing on the server, all AI routes serve Examples 1, 2, and 3 from `data/demo-cache.json` (`meta.source: "demo-cache"`).
  - Non-example inputs receive the explicit notice: `"Live AI is turned off on this public demo. Try Example 1, 2 or 3, or run locally with a free Gemini key."`
  - Small `"Demo Mode"` badge rendered in `HeaderBar` when server key is absent.
  - Added `npm run build:cache` (`scripts/build-cache.ts`) and `tests/e2e/demo-mode.spec.ts`.
- **Phase 2 (Code runners and the ticket drawer)**:
  - Browser code runners (`lib/runner/`): Pyodide Web Worker (`5s` execution timeout + worker reset), `sql.js` (`/wasm/sql-wasm.wasm`, order-insensitive unless `ordered`), isolated JS Web Worker (`4s` timeout, no DOM/network), sandboxed HTML/CSS iframe (`sandbox="allow-scripts"`, live preview, DOM + style checks via `postMessage`), and written/design depth checks.
  - `TicketDrawer` (`components/ticket/TicketDrawer.tsx`): Monaco editor (plus Plain Text toggle), live HTML preview, Run Tests, Ask Arjun hint counter, Submit for Review with PR-style comments, confetti on pass, and evidence recording.
  - API routes: `POST /api/ticket/brief` (with `extractRequiredIdentifiers` guard), `POST /api/mentor/hint` (Socratic), `POST /api/review/code` (deterministic `gradeTicket` score & pass/fail verdict).
  - `/board` Practice Tickets workbench for filtering and opening all 49 tickets.

## Test Results (Phase 2 Gate)
- `npm run build:cache`: Built `data/demo-cache.json` for `example_1`, `example_2`, `example_3`.
- `npm test` (Vitest): 16/16 passing (`tests/engine.test.ts`, `tests/ai-client.test.ts`).
- `npm run test:tickets`: 49/49 `referenceSolution` passing, 34/34 code tickets failing `starterCode` (0 weak).
- `npm run typecheck`: 0 errors.
- `npm run build`: Production build succeeded (22 routes).
- `npx playwright test`: 5/5 passing (`phase0`, `phase1` x2, `demo-mode`, `phase2` covering SQL, JS, HTML/CSS, Python + Arjun hint + PR review), 0 console errors.

## Phase 2 Rubric Gate Scores (Strict Rule: <= 6 until verified on deployed URL)
- Product Functionality & Implementation: 6/10 — All 4 browser code runners (Pyodide, sql.js, JS worker, HTML iframe), TicketDrawer, and Demo Mode pass locally; capped at 6 until verified on the deployed Vercel URL.
- AI Integration & Effectiveness: 6/10 — Brief identifier guard, Socratic hints, PR reviews, Demo Mode cache, and `HowAiDecided` work cleanly locally; capped at 6 until verified on Vercel.
- Problem Understanding & Relevance: 6/10 — Workplace-style tickets across 9 teams with real automated test grading; capped at 6 until verified on Vercel.
- UI/UX & User Experience: 6/10 — Monaco + live HTML preview + emerald/red test rows + PR review card + Demo Mode badge verified on desktop and 390px mobile with 0 console errors; capped at 6 until verified on Vercel.
- Innovation & Originality: 6/10 — 4 sandboxed in-browser runners paired with hybrid AI PR reviews and Socratic hints; capped at 6 until verified on Vercel.
- Demo Readiness: 5/10 — Demo Mode works with zero API key locally; waiting on GitHub push + deployed Vercel URL for live verification.

## Known Issues & Next Phase
- Next Phase: **Phase 3 — Career Explorer and Rotation Week** (`/explore` 12 role cards + fit rings, `/rotation` Quick Check & Full Rotation, `POST /api/career/match`, Career Snapshot card).
