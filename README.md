# DayOne

**"Don't plan your career. Start working in it."**

> **Pitch:** *The AI plays the people. Code keeps the facts honest.*

- **Repository:** https://github.com/Deepikachintamreddy/dayone-labs
- **Live URL:** https://dayone-labs.vercel.app
- **Demo Links (Both links show the same walkthrough):**
  - **Primary (Google Drive):** [Watch Demo on Google Drive](https://drive.google.com/file/d/1FgwbGe4OFiRm0c01vM2rzeVBsiKXZvFo/view?usp=sharing)
  - **Backup Mirror (YouTube):** [Watch Demo on YouTube](https://youtu.be/zt758PlFAa4) *(Provided as a backup mirror for reliability in case Google Drive preview fails to open or stalls on a judge's browser.)*
- **For Evaluators:** Click **"For Judges: 3 minute tour"** on `/` to launch the guided 8-step interactive walkthrough across all core screens.

> **IMPORTANT - Free-Tier API Limit & Judge Demo Notice:**  
> Because this project runs on Google Gemini's **free tier**, shared API keys quickly hit rate/quota limits (`API Limit Exceeded`) under concurrent traffic. To keep evaluation fast and reliable, live AI calls are turned off on the public demo, and all features for **For Judges: 3 minute tour** plus **Try Example 1, 2, and 3** (`Ananya Verma`, `Rohan Kulkarni`, `Meera Nair`) run smoothly from pre-verified `data/demo-cache.json`.  
> **Please go through the Judge Demo (`For Judges: 3 minute tour` or Examples 1-3) first.** If you enter custom inputs beyond the three cached personas - or hit a free-tier quota limit - the workspace shows a clear notification prompting you to **use your own free Gemini API key** in `.env.local`.

## Quick Overview & Key Features (Submission Summary)

- **Project Overview & Problem Solved:** Students and fresh graduates rarely lack effort; they struggle because career platforms rely on self-rated checkboxes and static playlists instead of real proof. **DayOne** places learners inside **DayOne Labs**, a simulated tech company where skills are proven against live browser-executed tests while deterministic code handles grading, Hire Readiness math, and weekly hour caps.
- **Key Features:**
  - **Simulated Tech Company Onboarding (`/join`, `#welcome`):** Captures background, interests, skills, and weekly hours, greeting interns with Meera (EM), Arjun (Senior Engineer), and Riya (Talent Partner).
  - **Rotation Week & Career Explorer (`/explore`, `/rotation`):** Try real tickets across 9 company teams (`fitScore` + execution + enjoyment) to earn a grounded Career Snapshot.
  - **Live Browser Code Runners (Ticket Drawer):** Executes Python (Pyodide Web Worker), SQL (`sql.js` WebAssembly), JavaScript (isolated Web Worker), HTML/CSS (sandboxed iframe DOM checks), and written/design rubrics right in the browser, paired with Socratic hints and PR reviews from Arjun.
  - **Performance Review & Gap Snapshot (`/review`):** Separates verified evidence from unverified self-ratings using a 3-series radar chart, Hidden Strength detection, and exact Gap Snapshot.
  - **Adaptive Sprint Board & `#standup` (`/board`, `/channels/standup`):** Topologically sorts missing prerequisites into hour-capped weekly sprints (80% learning/tickets, 20% project work), triggers live Sprint Diff replans when exam weeks hit, and includes Proof Checks + `.ics` export.
  - **Projects, Growth System & Interview Prep (`/projects`, `#kudos`, `/dashboard`, `/profile`, `/interview`, `/riya`, `/jd-check`):** GitHub repo reviews with grounded resume bullets, evidence-gated career ladder promotions (`Intern` -> `Junior` -> `Associate` -> `Full`), Three Questions Dashboard, SVG Journey Map, Ask Riya coaching, and JD Match analyzer.

---

## 2. Demo Video Chapters

| Timestamp | Chapter | Rubric Line Shown |
|---|---|---|
| 0:00 | The problem, the three questions, and DayOne Labs in one line | Problem Understanding and Relevance |
| 0:25 | Join as Example 1 (unsure student) and inspect `#welcome` messages | UI/UX, Personalisation |
| 0:50 | Career Explorer (9 teams, 12 roles), then Rotation Quick Check: live SQL ticket (`DL-108`), Arjun Socratic hint, and PR review | Product Functionality, AI Integration, Innovation |
| 1:40 | Career Snapshot matching problem statement labels + collapsible "How the AI decided" drawer | Problem Understanding, AI Integration |
| 2:00 | Performance Review: 3-series radar chart, Hidden Strength callout, Gap Snapshot, and Hire Readiness | AI Integration, Personalisation |
| 2:25 | Sprint Plan: Plan at a glance table, honest feasibility warning, and one-click resolution | Practical Value, Problem Understanding |
| 2:55 | `#standup`: "exams this week, only 3 hours, stuck on SQL join", Arjun hint, and Sprint Diff replan | Adaptability, AI Integration |
| 3:25 | Approved ticket, evidence-backed kudos in `#kudos`, Intern-to-Junior promotion, and Dashboard | UI/UX, Innovation |
| 3:50 | Interview Practice evaluation + India Prep Guide | Practical Value, Problem Understanding |
| 4:05 | Example 2 shown quickly: a different Gap Snapshot and Sprint Plan for a Full Stack student | Personalisation |
| 4:20 | Hybrid architecture diagram, automated test counts, AI evaluation table, and closing | AI Integration, Product Functionality |

---

## 3. The Problem & The Three Questions DayOne Answers

Students and fresh graduates rarely fail for lack of effort; they struggle because career portals offer generic advice, static roadmaps, and self-rated checkboxes that never test real engineering execution. Instead of making students read passively about roles, **DayOne** places them inside **DayOne Labs**, a simulated tech company where every skill claim must be earned against real automated tests.

Every key screen in DayOne consistently answers three questions for the student:

1. **Where do I stand?** Measured strictly by verified ticket passes and Proof Checks, kept visibly separate from unverified self-ratings.
2. **Where do I want to go?** Explored through 9 simulated company teams (12 roles) and hands-on Rotation Week tickets scored via weighted fit and enjoyment.
3. **What do I do next?** Driven dynamically by prerequisite-safe weekly sprints, a single `nextBestAction` recommendation, and daily `#standup` replanning.

---

## 4. Problem Statement Coverage

| Problem Statement Item | DayOne Feature | Route / Location |
|---|---|---|
| **Mission 1:** Clarify tech career direction for confused students | Career Explorer across 9 teams / 12 roles + fitScore breakdown | `/explore` |
| **Mission 2:** Validate interests through realistic hands-on work | Rotation Week tryouts with live browser code runners + Career Snapshot | `/rotation`, Ticket Drawer |
| **Mission 3:** Objectively evaluate current skills and pinpoint exact gaps | 3-series Radar Chart, Self-Rated vs Verified callouts, Gap Snapshot | `/review` |
| **Mission 4:** Generate structured, realistic, time-boxed study roadmaps | Topological prerequisite sprint planner + 80/20 learning-to-project packing | `/board` |
| **Mission 5:** Connect skill building to verifiable portfolio builds | Confidence Builder, Gap Closer, and Stretch Projects with GitHub README/tree review | `/projects` |
| **Mission 6:** Provide clear ongoing visibility into progress | SVG Career Journey Map, Hire Readiness chart, and Three Questions Dashboard | `/dashboard` |
| **Mission 7:** Build practical confidence and job readiness | 5-question Interview Practice, India Prep Guides, Ask Riya, JD Match Check | `/interview`, `/riya`, `/jd-check` |
| **Deliverable 1:** User Onboarding | 4-step guided intake (`/join`) + instant Example 1/2/3 personas | `/join`, `/` |
| **Deliverable 2:** Career Direction Module | `teamFit` deterministic engine + Riya `careerMatch` + Career Snapshot | `/explore`, `/rotation` |
| **Deliverable 3:** Interactive Practice & Evidence | 49 tickets (Python, SQL, JS, HTML/CSS, Written, Design) executed in-browser | Ticket Drawer |
| **Deliverable 4:** Skill & Gap Evaluation | Verified levels vs self-ratings, Hire Readiness formula, Performance Review | `/review` |
| **Deliverable 5:** Study Roadmap & Kanban | Plan at a glance phases, Kanban board, Proof Checks, `.ics` calendar export | `/board` |
| **Deliverable 6:** Project Builder | Tailored projects, Arjun GitHub repo review, Riya grounded resume bullets | `/projects` |
| **Deliverable 7:** Progress Tracking | Dashboard, Sprint Demo Days, `#kudos`, Career Ladder promotions, PNG retro card | `/dashboard`, `/profile`, `/channels/kudos` |
| **Deliverable 8:** Interview & Career Preparation | Mock interview evaluator, India rounds guide, Ask Riya chat, JD analyzer | `/interview`, `/riya`, `/jd-check` |
| **Success Criterion 1:** Accuracy of career & skill mapping | Deterministic fit/readiness/gap formulas validated by 17 unit tests | `lib/engine/*`, `tests/engine.test.ts` |
| **Success Criterion 2:** Strict schema & catalog grounding | Zod schemas + whitelist ID filtering + 100% hour budget enforcement | `lib/ai/schemas.ts`, `lib/ai/sprintHelpers.ts` |
| **Success Criterion 3:** Personalisation across varied backgrounds | Evaluated across 24 synthetic student profiles (`eval/report.md`) | `scripts/eval-ai.ts` |
| **Success Criterion 4:** Adaptability to real life constraints | `#standup` replanning with Sprint Diff + streak-safe Exam Mode toggle | `/channels/standup`, `/settings` |
| **Success Criterion 5:** Reliability without dead states | Demo Mode (`data/demo-cache.json`), friendly retries, offline SQL/JS/HTML fallbacks | `lib/ai/client.ts`, `/settings` |
| **Success Criterion 6:** Polished, accessible UX | Mobile-first 390px verified, keyboard navigation, loading skeletons, 0 console errors | `tests/e2e/*`, `eval/lighthouse.md` |

---

## 5. Sample Inputs and Outputs

### Example 1: Unsure 2nd-Year CS Student (Ananya Verma)
- **Input:** B.Tech Computer Science (2nd Year), interests in Artificial Intelligence & Problem Solving, self-rated Python and Basic Mathematics, Career Goal: Not sure.
- **Output on `/rotation` (Career Snapshot):** Recommends **AI/ML Engineer** and **Data Scientist**, recommending **Python**, **Statistics**, **Linear Algebra**, and **ML Fundamentals**.

![Example 1 Career Snapshot](docs/screenshots/phase3-career-snapshot.png)

### Example 2: Aspiring Full Stack Developer (Rohan Kulkarni)
- **Input:** Target role **Full Stack Developer**, current beginner skills HTML, CSS, and JavaScript.
- **Output on `/review` (Gap Snapshot):** Shows **Frontend Fundamentals** under Existing Skills, and **React**, **Backend Development**, **REST APIs**, **Databases**, and **Git** under Skills to Develop.

![Example 2 Gap Snapshot](docs/screenshots/phase4-gap-snapshot.png)

### Example 3: 12-Week AI/ML Engineer Roadmap (Meera Nair)
- **Input:** Target role **AI/ML Engineer**, Python + Basic Mathematics, **10 hours/week** across **12 weeks**.
- **Output on `/board` (Plan at a glance):** Produces 12 sprints (never exceeding 10 hours per week) grouped into 4 sequential phases: **Python and Mathematics** -> **Data Analysis** -> **Machine Learning** -> **Practical Application**.

![Example 3 Sprint Plan at a glance](docs/screenshots/phase5-sprint-plan.png)

---

## 6. Evaluation Criteria Map

| Criterion / Dimension | How DayOne Addresses It | Where to See It (Route / Video / File) |
|---|---|---|
| **Product Functionality (25%)** | Real browser runtimes (Pyodide Worker, sql.js WASM, JS Worker, HTML iframe), 49 tested tickets, full state export/import | Ticket Drawer, `/board`, `/settings`, Video 0:50, `lib/runner/*` |
| **AI Integration (20%)** | 17 scoped Gemini JSON tasks with Zod validation, 1 auto-retry, deterministic fallbacks, "How the AI decided" panels | Every AI card across the workspace, Video 1:40 & 4:20, `lib/ai/*` |
| **Problem Understanding (15%)** | Answers Where do I stand / Where am I going / What is next on every key screen; separates verified proof from claims | `/dashboard`, `/review`, `/rotation`, Video 0:00, `lib/engine/skills.ts` |
| **UI/UX Experience (15%)** | Calm off-white/indigo/amber workspace UI, journey stepper, `#channels`, 0 console errors, 390px verified, Accessibility 100 on Dashboard | All routes, Video 0:25 & 3:25, `components/layout/AppShell.tsx` |
| **Innovation (10%)** | Simulated company with Rotation Week, Socratic 3-attempt guard, evidence-gated career ladder promotions (Intern -> Junior -> Associate -> Full) | `/rotation`, Ticket Drawer, `/channels/kudos`, `/profile`, Video 0:50 & 3:25 |
| **Demo Readiness (15%)** | One-click 8-step Evaluator Tour ("For Judges: 3 minute tour"), Demo Mode cache for Examples 1-3, Settings Fast-Forward helper | Landing `/`, `/settings`, `components/tour/EvaluatorTour.tsx` |
| **Personalisation** | Profile summary + ticket scores + enjoyment scores shape role matches, hints, reviews, and sprint items | `/rotation`, `/board`, `/dashboard`, Video 4:05, `eval/report.md` |
| **Adaptability** | Natural-language `#standup` replans remaining weeks with a side-by-side Sprint Diff; Exam Mode pauses streaks safely | `/channels/standup`, `/settings`, Video 2:55, `app/api/sprint/replan/route.ts` |
| **Practical Value** | Indian fresher prep guides, GitHub repo reviews with grounded resume bullets, JD Match analyzer, `.ics` calendar & 1080x1350 PNG retro export | `/projects`, `/interview`, `/jd-check`, `/board`, `/dashboard` |

---

## 7. How the AI Works

### Three AI Teammates
- **Meera (Engineering Manager):** Warm and structured. Writes `#welcome` messages, conducts Performance Reviews (`/review`), plans and replans sprints (`/board`, `#standup`), assigns projects (`/projects`), and posts evidence-backed kudos & promotion approvals (`#kudos`).
- **Arjun (Senior Engineer):** Precise and Socratic. Rewrites workplace ticket briefs preserving every identifier, provides Socratic hints without spoiling full code before 3 attempts, grades PR-style code reviews & Proof Checks, and audits submitted GitHub repos.
- **Riya (Talent Partner):** Practical and realistic about tech hiring in India. Summarizes Rotation Week Career Snapshots, scores mock interview answers (`/interview`), powers Q&A coaching (`/riya`), generates grounded resume bullets, and extracts skills from Job Descriptions (`/jd-check`).

### All AI Tasks (`app/api/*` + `lib/ai/prompts.ts`)
1. `welcome` (`POST /api/persona/welcome`): Personalized 3-person onboarding thread in `#welcome`.
2. `ticketBrief` (`POST /api/ticket/brief`): Friendly Slack-style task brief preserving verified code identifiers.
3. `mentorHint` (`POST /api/mentor/hint`): Single Socratic hint + guiding question on failing tests.
4. `codeReview` (`POST /api/review/code`): PR-style review gated on actual automated test results.
5. `careerMatch` (`POST /api/career/match`): Recommends 1-2 roles and skills grounded in fitScore and enjoyment.
6. `performanceReview` (`POST /api/review/write`): Synthesizes verified strengths and target gaps into Gap Snapshot.
7. `proofCheck` (`POST /api/review/check`): Generates 2 concept/applied questions and grades student responses (0-10).
8. `sprintPlan` (`POST /api/sprint/plan`): Assigns tickets, resources, and capstones inside engine sprint skeletons.
9. `standup` (`POST /api/standup/respond`): Interprets daily updates, surfaces blocker hints, and triggers replans.
10. `sprintReplan` (`POST /api/sprint/replan`): Adjusts future sprints cleanly and explains changes in a Sprint Diff.
11. `kudos` (`POST /api/kudos`): Celebrates verified milestones using real ticket IDs and XP figures.
12. `projectAssign` (`POST /api/projects/assign`): Tailors Confidence Builder, Gap Closer, and Stretch builds with build steps.
13. `projectReview` (`POST /api/projects/review`): Evaluates GitHub repo README + file tree against acceptance criteria + outputs resume bullets.
14. `interviewEvaluate` (`POST /api/interview/evaluate`): Scores mock answers out of 10 with model outline and follow-up.
15. `riyaChat` (`POST /api/riya/chat`): Context-aware career mentoring grounded in verified skill levels and sprint status.
16. `jdAnalyze` (`POST /api/jd/analyze`): Maps pasted job descriptions cleanly to DayOne skills + unmatched terms.

### Hybrid Architecture

```mermaid
flowchart LR
  UI["Student Workspace (Next.js App Router + Zustand)"] --> Runners["Browser Runners (Pyodide Worker, sql.js WASM, JS Worker, HTML Iframe)"]
  Runners -->|Real Pass/Fail Counts| Engine["Deterministic Engine (lib/engine/*): fitScore, gradeTicket, skillLevels, hireReadiness, planSprints, rewards"]
  UI -->|"Compact Student Payload + Engine Facts"| API["Next.js Server Routes (app/api/*)"]
  API -->|"GEMINI_API_KEY present"| Gemini["Gemini API (JSON Mode + Response Schema)"]
  API -->|"Missing Key (Demo Mode) or Error"| Cache["Verified demo-cache.json (Examples 1-3) or Friendly Fallback"]
  Gemini --> Zod["Zod Schema Validator + 1 Error-Guided Retry"]
  Zod --> Sanitize["Catalog Whitelist Filter + Hour Budget Enforcement (lib/ai/sprintHelpers.ts)"]
  Cache --> Sanitize
  Sanitize -->|"JSON + Audit Payload ('How the AI decided')"| UI
```

### Grounding, Validation, and AI Evaluation Results (`eval/report.md`)
Every AI response passes strict Zod validation (`lib/ai/schemas.ts`), whitelist ID filtering against `data/skills.json`, `data/roles.json`, and `data/tickets.json`, plus post-generation hour clamping inside `hydrateSprintsFromAi`. Every AI card exposes a collapsible **"How the AI decided"** drawer built directly from the actual request inputs.

*Note on run environment:* Evaluated across **24 varied synthetic student profiles** (`npm run eval:ai`). Because `.env.local` has no `GEMINI_API_KEY` in this workspace environment, `scripts/eval-ai.ts` executed in **Deterministic Engine + Schema/Sanitization Stress Harness** mode (testing `DEMO_CACHE` payloads + adversarial `DL-9999` / over-budget stress cases).

| Metric | Measured Result | Notes |
|---|---|---|
| Synthetic profiles evaluated | 24 | Covers B.Tech/BE/BCA/BSc/BBA/MCA, 4h-20h/wk, all 12 roles |
| Schema valid rate on first try | 48/48 (100.0%) | Validated with `CareerMatchOutputSchema` and `SprintPlanOutputSchema` |
| Invented IDs detected before cleanup | 4/148 (2.70%) | Includes adversarial `DL-9999` stress injections stripped cleanly |
| Invented IDs remaining after cleanup | 0 | `hydrateSprintsFromAi` rejects any non-catalog ID |
| Hour budget violations after enforcement | 0/264 sprints (0 violations) | Verified every packed sprint total <= profile `hoursPerWeek` |
| Distinct target/recommended roles | 12 distinct roles across 24 profiles | Driven by `teamFit` and student career goal |
| Mean pairwise sprint item difference (Jaccard) | 79.9% | Higher % means stronger per-profile roadmap personalisation |

---

## 8. What's New Compared With Conventional Career Platforms

| Conventional Career Platforms | DayOne Labs |
|---|---|
| **Self-rated skills:** Learners pick checkboxes ("I know SQL 4/5") with no proof. | **Skills proven by tests:** Ticket scores and Proof Checks set verified levels separately from self-ratings. |
| **Static roadmap:** Fixed checklists that break the week exams or life intervene. | **Sprints replanned through standups:** Daily `#standup` updates trigger Sprint Diff plans that respect reduced hour budgets. |
| **Reading about careers:** Long articles describing job titles passively. | **Rotation Week:** Students try short real tickets across 9 teams and score enjoyment + execution before deciding. |
| **Points:** Arbitrary streak badges or leaderboards decoupled from capability. | **Promotions earned through evidence:** Intern -> Junior -> Associate -> Full tiers require verified readiness, passed tickets, shipped projects, and interviews. |
| **A single chatbot:** One generic chat box giving unverified pep talks. | **Three AI teammates with distinct jobs:** Meera (EM), Arjun (Senior Engineer), and Riya (Talent Partner) collaborate through shared workspace truth. |

---

## 9. Engine Formulas in Plain Words

- **Team Fit (`teamFit`):** Total score out of 100 combining **50% interest tag overlap** with the role, **35% weighted overlap of existing skill ratings** against role requirements, and **15% education branch alignment**.
- **Ticket Grading (`gradeTicket`):** Fraction of hidden tests passed minus **0.1 per Arjun hint used**. If all hidden tests pass, the minimum guaranteed passing score is **0.5**. A ticket verifies a skill level when its score is **0.7 or higher**.
- **Skill Levels (`skillLevels`):** Every skill tracks `verifiedLevel` (highest ticket level passed at score >= 0.7 or Proof Check level passed) and `selfLevel` separately. Skills with `verifiedLevel == 0` remain clearly marked **unverified**.
- **Hire Readiness (`hireReadiness`):** Computed strictly from verified skill levels (never unverified self-ratings): `round( sum(min(verified, target) * weight) / sum(target * weight) * 100 )`.
- **Sprint Packing (`planSprints`):** Topologically sorts missing role skills and transitive prerequisites (Kahn's algorithm), packs learning/ticket work into **80%** of weekly hours and project time into **20%**, never exceeding `hoursPerWeek`. If capacity is exceeded, it prioritizes highest-impact skills and reports `feasible: false` with exact suggested adjustments.

---

## 10. Testing & Quality Results

### Automated Checks (`eval/tests.md`)
- `npm run typecheck`: **Passed (0 TypeScript errors)** (`strict: true`, no `any`).
- `npm run build`: **Passed** (Next.js production build across all 38 App Router & API routes).
- `npm test` (`vitest run`): **17 / 17 unit tests passed** (`tests/engine.test.ts` 11 tests, `tests/ai-client.test.ts` 6 tests).
- `npm run test:tickets`: **49 / 49 reference solutions passed** (15 Python via Pyodide, 6 SQL via `sql.js`, 8 JS, 5 HTML/CSS via jsdom, 13 Written, 2 Design) and **34 / 34 executable code tickets verified to fail hidden tests on their `starterCode`** (`0` weak tests).
- `npx playwright test`: **13 / 13 E2E browser specs passed** across 11 test files with **0 console errors**, covering Demo Mode, all 4 browser code runners, Examples 1-3 exact assertions, the 8-step Evaluator Tour, Fast-Forward, blocked-Pyodide CDN fallback, Fast 3G throttling, and 390px mobile layout.

### Lighthouse Results (`eval/lighthouse.md`)
Measured via Lighthouse CLI v13.6.0 against local production `next start` (`http://127.0.0.1:3005`):

| Route | Performance | Accessibility | Best Practices | SEO | FCP | LCP | CLS |
|---|---|---|---|---|---|---|---|
| `/` (Landing) | 83 | 93 | 100 | 100 | 0.8 s | 0.8 s | 0 |
| `/dashboard` (Workspace) | 84 | 100 | 100 | 100 | 0.8 s | 0.8 s | 0 |

---

## 11. Tech Stack & AI Tools Used & Their Contribution

### AI Tools Used & Their Contribution
- **Google Gemini API (`@google/genai`, `gemini-2.5-flash`):** Powers natural-language reasoning across 16 scoped JSON tasks (onboarding messages, Slack-style ticket briefs preserving code identifiers, Socratic hints, PR reviews, Career Snapshots, Performance Reviews, sprint item selection, daily standups, Sprint Diff explanations, project reviews, interview grading, Ask Riya coaching, and JD skill extraction) strictly validated with Zod schemas and grounded against catalog allowlists.
- **Google Antigravity:** Used end-to-end as the AI engineering workspace to design the hybrid architecture, implement UI routes and deterministic engines, write unit/ticket/Playwright test suites, run Lighthouse and 24-profile stress evaluations, and verify all code quality gates.

### Tech Stack Used
- **Framework & UI:** Next.js 15 App Router, React 19, TypeScript (strict), Tailwind CSS v4, shadcn/ui patterns, `lucide-react`, Recharts, `framer-motion`, `canvas-confetti`, `@monaco-editor/react`.
- **State & Validation:** Zustand (`persist` middleware on `localStorage`), Zod schemas.
- **In-Browser Code Runtimes:** Pyodide Web Worker (`public/workers/pyodide.worker.js`), `sql.js` WebAssembly (`public/wasm/sql-wasm.wasm`), isolated JS Web Worker, sandboxed HTML/CSS iframe runner.
- **Testing & Hosting:** Vitest, `tsx`, Playwright Chromium E2E, Lighthouse CLI, Vercel deployment target.

---

## 12. How to Run the Project (Local Setup)

```bash
# 1. Clone repository and enter directory
git clone https://github.com/Deepikachintamreddy/dayone-labs.git
cd dayone-labs

# 2. Install dependencies
npm install

# 3. Configure environment variables (optional for Demo Mode; required for Live AI)
cp .env.example .env.local
# Edit .env.local and add GEMINI_API_KEY=... and GEMINI_MODEL=gemini-2.5-flash

# 4. Run development server
npm run dev

# 5. Run automated verification suites
npm test                 # Unit tests (engine + AI client)
npm run test:tickets     # Validate all 49 referenceSolutions & 34 starter failures
npm run eval:ai          # Run 24-profile evaluation harness -> eval/report.md
npm run build            # Build production bundle
npx playwright test      # Run full 13-test Chromium E2E suite
```

---

## 13. Folder Structure, Limitations & Fictional Workspace Note

### Folder Structure
- `app/`: Next.js App Router pages (`/`, `/join`, `/explore`, `/rotation`, `/review`, `/board`, `/projects`, `/dashboard`, `/interview`, `/riya`, `/jd-check`, `/profile`, `/settings`, `/channels/*`) and `app/api/*` route handlers.
- `components/`: Layout shell, Evaluator Tour, UI primitives, code ticket drawer, Recharts visualizations, SVG Journey Map, and modals.
- `data/`: Static JSON datasets (`skills.json` [45 skills], `roles.json` [12 roles / 9 teams], `tickets.json` [49 tickets], `examples.json`, `insights.json` [96 cards], `prep-guides.json`, `demo-cache.json`).
- `eval/`: Measured evaluation artifacts (`report.md`, `tests.md`, `lighthouse.md`).
- `lib/`: Deterministic career engine (`lib/engine/*`), AI client/prompts/schemas (`lib/ai/*`), browser & Node code runners (`lib/runner/*`), Zustand store, GitHub API helper, and `.ics` / PNG exporters.
- `public/`: Static Pyodide Web Worker and local `sql-wasm.wasm`.
- `scripts/`: Verification & cache scripts (`test-tickets.ts`, `build-cache.ts`, `eval-ai.ts`).
- `tests/`: Vitest unit suites and Playwright E2E test specs (`tests/e2e/*`).

### Limitations
- Persistence uses browser `localStorage` without user accounts (`Export JSON` / `Import JSON` in `/settings` backs up workspace progress).
- **Free-Tier API Limits:** Because the Gemini API free tier has strict requests-per-minute/day quotas that can trigger "API limit exceeded" errors during public judging, the hosted site runs in Demo Mode via pre-verified `data/demo-cache.json` for **"For Judges: 3 minute tour"** and **Examples 1, 2, and 3**. When a visitor explores custom non-cached inputs (or hits a `429` rate limit), DayOne displays a notification instructing them to use their own free `GEMINI_API_KEY` locally in `.env.local`.
- **Live Deployment:** Deployed at https://dayone-labs.vercel.app (in Demo Mode without a server `GEMINI_API_KEY`; run locally with `.env.local` for live Gemini responses on arbitrary custom inputs).

### Fictional Company Notice
*DayOne Labs and its teammates (Meera, Arjun, and Riya) are entirely fictional characters inside a learning simulation designed for structured career practice.*
