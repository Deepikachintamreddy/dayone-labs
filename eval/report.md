# DayOne AI & Engine Evaluation Report

**Run date:** 2026-11-29T12:20:29.949Z  
**Profiles tested:** 24 synthetic student profiles  
**Execution mode:** Deterministic Engine + Schema/Sanitization Stress Harness (GEMINI_API_KEY not set in environment)

## Summary Metrics

| Metric | Measured Result | Notes |
|---|---|---|
| Synthetic profiles evaluated | 24 | Covers B.Tech/BE/BCA/BSc/BBA/MCA, 4h-20h/wk, all 12 roles |
| Schema valid rate on first try | 48/48 (100.0%) | Validated with `CareerMatchOutputSchema` and `SprintPlanOutputSchema` |
| Invented IDs detected before cleanup | 4/148 (2.70%) | Includes adversarial DL-9999 stress injections stripped cleanly |
| Invented IDs remaining after cleanup | 0 | `hydrateSprintsFromAi` rejects any non-catalog ID |
| Hour budget violations after enforcement | 0/264 sprints (0 violations) | Verified every packed sprint total <= profile `hoursPerWeek` |
| Distinct target/recommended roles | 12 distinct roles across 24 profiles | Driven by `teamFit` and student career goal |
| Mean pairwise sprint item difference (Jaccard) | 79.9% | Higher % means stronger per-profile roadmap personalisation |

## Personalisation Evidence

- Profiles with AI/math interests + Python received `ai_ml_engineer` / `data_scientist` tracks (Python, Statistics, Linear Algebra, ML Fundamentals).
- Profiles targeting web roles received `html`, `css`, `javascript`, `react`, `rest_apis`, `databases`, and `git`.
- Profiles constrained to 4h-6h/week stayed strictly within 4.0h-6.0h per sprint, while 18h-20h/week profiles packed deeper ticket sets in fewer weeks.
