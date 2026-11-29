# DayOne Build Progress

Last updated: Phase 5 (Sprint Plan & Board)

## Deployment Status
- Deployed URL: **Pending** (waiting for GitHub remote push + Vercel deploy; Demo Mode runs cleanly without `GEMINI_API_KEY`).

## Completed Phases
- **Phase 0–4**: Foundation, `/join` + `#welcome`, Demo Mode (`build:cache`), 4 Browser Code Runners + `TicketDrawer`, `/explore` + `/rotation` Career Snapshot, `/review` Radar + Gap Snapshot.
- **Phase 5 (Sprint Plan — personalised roadmap)**:
  - `POST /api/sprint/plan` + `lib/ai/sprintHelpers.ts`: Topological sort via `planSprints`, strict ID filtering, hard weekly hour cap (`<= hoursPerWeek`), real calendar dates, and capstone project placement in final 2 sprints.
  - Honest feasibility check when total hours exceed budget (`"Extend to N weeks"` and `"Increase to M hours/week"` 1-click recalculations).
  - `/board`: `Plan at a glance` table via `groupPhases()`, Sprint 1–N selector, Demo Day milestone (+40 XP), button-driven 4-column Kanban, and Proof Check modal (`POST /api/review/check`) raising verified levels (+15 XP) or adding revision (+5 XP).

## Test Results (Phase 5 Gate)
- `npm run build:cache`: Updated `demo-cache.json` (`sprintPlan`, `proofCheckGenerate`, `proofCheckGrade`).
- `npm test`: 17/17 passing; `npm run test:tickets`: 49/49 ref pass, 34/34 starter fail.
- `npm run typecheck`: 0 errors; `npm run build`: succeeded.
- `npx playwright test tests/e2e/phase5.spec.ts`: Passed in 5.0s (Example 3 produces 12 weeks, `<= 10h/week`, 4 ordered phases `Python and Mathematics -> Data Analysis -> Machine Learning -> Practical Application`, Proof Check passes, 390px clean, 0 console errors).

## Next Phase
- **Phase 6**: `/dashboard`, `#standup` (`POST /api/standup/respond`), dynamic replanning (`POST /api/sprint/replan` + Sprint Diff card), and Exam Mode.
