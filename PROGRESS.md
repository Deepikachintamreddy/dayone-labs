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

- **Phase 6**: `/dashboard` (`JourneyMapSvg`, `ReadinessLineChart`), `#standup` (`POST /api/standup/respond`), dynamic replanning (`POST /api/sprint/replan` + Sprint Diff card), Exam Mode (`tests/e2e/phase6.spec.ts` passing).
- **Phase 7**: Growth system (`/channels/kudos`, `/channels/my-team`, `/profile` badges/insight cards/Verified Skill Record, `PromotionModal`, optional Web Audio sound toggle, auto-kudos on ticket pass; `tests/e2e/phase7.spec.ts` passing).
- **Phase 8 & 9**: Assigned Projects (`/projects`, `POST /api/projects/assign`, `POST /api/projects/review` with public GitHub README/tree fetch), Interview Practice Room & India Prep Guide (`/interview`, `POST /api/interview/evaluate`), Ask Riya (`/riya`, `POST /api/riya/chat`), JD Check (`/jd-check`, `POST /api/jd/analyze`), 1080x1350 Retrospective PNG download (`lib/export/retroPng.ts`), and Calendar `.ics` export (`lib/export/icsExport.ts`). Verified via `npm run build:cache`, `npm run typecheck`, `npm run build`, and `npx playwright test tests/e2e/phase8_9.spec.ts` (1 passed, 0 console errors).

## Next Phase
- **Phase 10**: Evaluator Tour, Settings Fast-Forward helper, full persona & resilience E2E tests, `npm run eval:ai` (`eval/report.md`), Lighthouse & test summary (`eval/lighthouse.md`, `eval/tests.md`), complete `README.md`, security audit, and final Rubric Gate.
