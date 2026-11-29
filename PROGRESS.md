# DayOne Build Progress

Last updated: Phase 3 (Career Explorer and Rotation Week)

## Deployment Status
- Deployed URL: **Pending** (waiting for GitHub remote push + Vercel deploy; Demo Mode runs cleanly without `GEMINI_API_KEY`).

## Completed Phases
- **Phase 0 (Foundation)**: Engine, 45 skills, 12 roles across 9 teams, 49 live-testable tickets (`49/49` ref pass, `34/34` starter fail), Gemini wrapper, AppShell, Landing Page.
- **Phase 1 (Joining and the workspace)**: 4-step `/join` form, `POST /api/persona/welcome`, `#welcome` sequential persona stream, background Pyodide worker preload, `/wasm/sql-wasm.wasm` check in `/settings`.
- **Demo Mode (Pre-Phase 2)**: Cache-backed Responses (`meta.source: "demo-cache"`) for Examples 1-3 when `GEMINI_API_KEY` is missing, explicit non-example notice, `"Demo Mode"` header badge, `npm run build:cache`.
- **Phase 2 (Code runners and the ticket drawer)**: Pyodide Web Worker, `sql.js`, JS Web Worker, HTML/CSS sandboxed iframe with live preview, `TicketDrawer`, `/board` Practice Tickets workbench, Arjun brief/hint/PR review routes.
- **Phase 3 (Career Explorer and Rotation Week)**:
  - `/explore`: All 12 roles across 9 teams with search, team filter, interest tag chips, SVG fit score rings, deterministic "Why you" breakdown, "Try in Rotation", and "Choose this path".
  - `/rotation`: Meera's Rotation Plan, Quick Check (`~10m`, labelled "Early estimate") & Full Rotation (adaptive 3 tickets/team), always starting with a fast SQL/JS/HTML ticket, per-team 1-5 emoji enjoyment + notes, `POST /api/career/match` (40% performance + 35% enjoyment + 25% fit), Career Snapshot card (`Recommended Career Paths`, `Suggested Next Step`, `Recommended Skills`, `Suggested Action`), `HowAiDecided`, and "Join the <team>" CTA.

## Test Results (Phase 3 Gate)
- `npm run build:cache`: Built `data/demo-cache.json` (`welcome`, `ticketBrief`, `mentorHint`, `codeReview`, `careerMatch`) for `example_1`, `example_2`, `example_3`.
- `npm test` (Vitest): 17/17 passing (`tests/engine.test.ts`, `tests/ai-client.test.ts`).
- `npm run test:tickets`: 49/49 `referenceSolution` passing, 34/34 code tickets failing `starterCode` (0 weak).
- `npm run typecheck`: 0 errors.
- `npm run build`: Production build succeeded (23 routes).
- `npx playwright test`: 6/6 passing (`phase0`, `phase1` x2, `demo-mode`, `phase2`, `phase3` verifying Example 1 Career Snapshot with `AI/ML Engineer`, `Data Scientist`, `Python`, `Statistics`, `Linear Algebra`, `ML Fundamentals`), 0 console errors.

## Phase 3 Rubric Gate Scores (Strict Rule: <= 6 until verified on deployed URL)
- Product Functionality & Implementation: 6/10 — `/explore`, `/rotation` adaptive ticket queue, `POST /api/career/match`, and Career Snapshot pass end-to-end locally; capped at 6 until verified on Vercel.
- AI Integration & Effectiveness: 6/10 — `careerMatch` role/skill ID filtering, 40/35/25 engine weighting, Demo Mode cache, and `HowAiDecided` verified locally; capped at 6 until verified on Vercel.
- Problem Understanding & Relevance: 6/10 — Example 1 produces exact `AI/ML Engineer` + `Data Scientist` recommendations and India entry titles; capped at 6 until verified on Vercel.
- UI/UX & User Experience: 6/10 — Fit rings, "Why you" breakdown, emoji enjoyment ratings, and 390px responsiveness verified with 0 console errors; capped at 6 until verified on Vercel.
- Innovation & Originality: 6/10 — "Discover by doing" Rotation Week starting on fast SQL/JS/HTML live tickets before committing to a role; capped at 6 until verified on Vercel.
- Demo Readiness: 5/10 — All flows pass locally in Demo Mode; awaiting GitHub push + deployed Vercel URL.

## Known Issues & Next Phase
- Next Phase: **Phase 4 — Performance Review (skill gap analysis)** (`/review` 3-series radar chart, self-view vs evidence callouts, Hire Readiness, `POST /api/review/write`, Gap Snapshot, Example 2 gate check).
