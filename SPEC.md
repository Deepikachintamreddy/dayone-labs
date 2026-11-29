# DayOne: Complete Build Specification

"Don't plan your career. Start working in it."

This file is the single source of truth for building DayOne, an AI career development platform for the UnsaidTalks AI-Powered Career Development Hackathon. It covers everything from an empty folder to a submission ready public repository.

---

## PART A. FOR THE HUMAN (do these before starting the agent)

1. Create a free Gemini API key in Google AI Studio. Note the exact model ID of the latest Flash model shown in AI Studio (model names change often, so copy it from there).
2. Create a free Vercel account and a GitHub account (if not already).
3. Create an empty folder, open it in Antigravity, and put this file in the root as `SPEC.md`.
4. Create `.env.local` in the root with:
   ```
   GEMINI_API_KEY=your_key_here
   GEMINI_MODEL=exact_model_id_from_ai_studio
   ```
5. Paste this into the Antigravity agent:
   ```
   Read SPEC.md fully before doing anything, then follow PART B exactly. Start with Phase 0.
   ```
6. After each phase, check the screenshots and gate report, then reply "continue" or tell the agent what to fix.
7. At the end, follow PART E (demo video) and PART F (submission checklist) yourself.

---

## PART B. INSTRUCTIONS FOR THE AGENT

### B1. How to work through this file

- Work strictly one phase at a time, in order: Phase 0 to Phase 10 (PART D).
- Before each phase, re-read that phase and PART C (the rules). If anything conflicts, PART C wins.
- After each phase, run the RUBRIC GATE (PART D, end) and fix every issue it finds before moving on.
- Keep `PROGRESS.md` updated after every phase: what was built, test results, rubric scores, known issues, next phase.
- STOP_AFTER_EACH_PHASE: yes. After the gate, show screenshots and the gate report, then wait for the human to reply "continue". (If the human changes this to "no", continue automatically but still run every gate.)
- Never skip a gate. Never start a new phase with failing tests or console errors. Never mark a feature done unless it works on the deployed URL.
- If context is lost, read SPEC.md and PROGRESS.md and continue from the last completed phase.
- If something is unclear, check this file first, then ask the human. Do not invent requirements that conflict with this file.

---

## PART C. PRODUCT AND ENGINEERING RULES

### C1. The hackathon rubric (every decision must earn marks here)

| Criterion | Weight |
|---|---|
| Product Functionality and Implementation | 25% |
| AI Integration and Effectiveness | 20% |
| Problem Understanding and Relevance | 15% |
| UI/UX and User Experience | 15% |
| Innovation and Originality | 10% |
| Working Demonstration Recording | 15% |

Scoring dimensions: Personalisation, AI Effectiveness, Practical Value, User Experience, Adaptability, Innovation.

The organisers state: a polished presentation will not compensate for a non functional product, and a few well implemented core features are better than many features. When in doubt, choose reliability over features.

### C2. The problem we solve

Students and fresh graduates do not know which tech career to pursue, what skills they need, or whether they are making progress. They rely on scattered resources and generic roadmaps. DayOne moves a student from career confusion to a structured development journey by answering three questions on every key screen:

1. Where do I stand?
2. Where do I want to go?
3. What do I do next?

### C3. The concept

DayOne Labs is a simulated tech company where students start working before their first job. A student joins as an Intern, works on real tickets graded by real tests, gets reviewed, plans sprints, and gets promoted as they prove skills.

AI teammates (all fictional, initials avatars on coloured circles, no photos):
- Meera, Engineering Manager: warm and organised. Assigns tickets, runs daily standups, writes performance reviews, plans and replans sprints, approves promotions.
- Arjun, Senior Engineer: precise and encouraging. Reviews code and written answers, gives Socratic hints, never gives a full solution before the student has tried 3 times.
- Riya, Talent Partner: friendly and practical. Career guidance chat, interview practice, job description analysis.

The UI is an original modern workplace style app (team channels plus an issue board). No real brand names, logos or look alike designs of real products.

### C4. Teams and roles (12 roles in 8 teams)

| Team | Roles |
|---|---|
| AI team | AI/ML Engineer |
| Data team | Data Scientist, Data Analyst |
| Web Platform team | Full Stack Developer, Frontend Developer, Backend Developer |
| Core Engineering | Software Engineer (DSA focused) |
| Data Platform | Data Engineer |
| Cloud team | DevOps/Cloud Engineer |
| Security team | Cybersecurity Analyst |
| Mobile team | Mobile Developer |
| Product team | Technical Product Manager |

### C5. Hybrid architecture (the most important rule)

- The deterministic engine in code owns facts and maths: skill graph, prerequisites, ticket grading, skill levels, Hire Readiness, gaps, sprint packing, XP, promotions.
- The LLM owns reasoning and language: ticket briefs, hints, code review, career match explanations, performance review text, sprint item selection, standup replies, replans, interview questions and feedback, kudos, career chat, JD extraction.
- The LLM only selects from IDs we pass in (skills, roles, tickets, resources, projects). Code removes any ID that does not exist.
- Hour totals are enforced in code after every AI plan.
- Every AI output is JSON validated with Zod. On invalid output: one retry with the validation error included. On second failure: a graceful fallback. Fallback text built from templates must never claim to be AI written.
- Pitch line for the README: "The AI plays the people. Code keeps the facts honest."

### C6. Tech stack

- Next.js 15 App Router, TypeScript strict (no `any`)
- Tailwind CSS, shadcn/ui, lucide-react, framer-motion, Recharts, canvas-confetti
- Zustand with persist middleware (localStorage) for state
- Zod for all schemas
- `@google/genai` for Gemini, called only from server route handlers, using JSON output mode with a response schema where supported. Read `GEMINI_API_KEY` and `GEMINI_MODEL` from env. Never expose the key to the client.
- Code execution in the browser: Pyodide (in a Web Worker, preloaded in the background after joining), sql.js, a sandboxed Web Worker for JavaScript, a sandboxed iframe for HTML/CSS
- `@monaco-editor/react` for the code editor
- Vitest for unit tests, Playwright for end to end tests
- No login. One local guest profile with Export JSON and Import JSON buttons in Settings.
- Deploy on Vercel.

### C7. Feature map (each item maps to the problem statement)

| # | Feature | Route | Problem statement item |
|---|---|---|---|
| 1 | Joining form | /join | Deliverable 1 User Onboarding |
| 2 | Career Explorer | /explore | Mission 1, Deliverable 2 |
| 3 | Rotation Week with Career Snapshot | /rotation | Mission 1 and 2, Example 1 |
| 4 | Tickets with live tests | ticket drawer | Mission 2, Deliverable 3 |
| 5 | Performance Review with Gap Snapshot | /review | Mission 3, Deliverable 4, Example 2 |
| 6 | Sprint Plan and board | /board | Mission 4, Deliverable 5, Example 3 |
| 7 | Assigned Projects | /projects | Mission 5, Deliverable 6 |
| 8 | Dashboard | /dashboard | Mission 6, Deliverable 7 |
| 9 | Standup and replan | #standup | Adaptability |
| 10 | Interview Practice, Prep Guide, Ask Riya | /interview, /riya | Mission 7 |
| 11 | Growth system and profile | /profile | Encouragement, UX, Innovation |
| 12 | Evaluator Tour | landing | All rubric lines |
| 13 | Optional: JD Check, GitHub review, retro image, .ics | various | Mission 7, Practical Value |

### C8. "How the AI decided" panel (AI Effectiveness and Personalisation)

Every AI generated card has a collapsible "How the AI decided" panel listing the exact student data sent to the model (for example: "SQL ticket score 0.6, 3 hours this week, enjoyment 5 of 5 for Data team, goal: Not sure") and which engine values were used. Build it from the request payload in code, never from the model's own claims.

### C9. UX rules

- A journey stepper is always visible on desktop (Join, Explore, Rotation, Review, Sprint, Grow) and collapses to a compact progress bar on mobile.
- After joining, the Dashboard is the home page. Channels are secondary.
- One primary action per screen.
- Skeleton loaders and persona typing indicators during every AI wait. Disable buttons while loading.
- Empty states always say what to do next. Errors are friendly with a Retry button.
- Mobile first, tested at 390px width. Keyboard navigable, visible focus rings, WCAG AA contrast, respects prefers-reduced-motion.
- No dead buttons, no "Coming soon", no placeholder text.
- Design: warm and original. Off white surfaces, deep indigo primary, amber for the next action, emerald for passed tests and success, soft red only for failed tests. Inter or Geist font. Rounded 2xl cards, soft shadows, generous spacing. Chat messages animate in with a short typing indicator.
- Kindness: no leaderboards, no comparison with other students, no guilt messages. XP never decreases.

### C10. Layout

- Left rail: DayOne Labs workspace name, channels (#welcome, #my-team, #standup, #kudos), and nav (Dashboard, Explore, Rotation, Review, Board, Projects, Interview, Ask Riya, Profile, Settings).
- Main area: the current page.
- Right drawer: the open ticket or a chat thread.
- Header: student name, current title (for example "Junior Data Scientist"), XP bar, streak.

### C11. Data files (in /data, typed in /lib/types.ts)

1. `skills.json`: about 45 skills.
2. `roles.json`: the 12 roles.
3. `tickets.json`: at least 44 tickets covering every team, including at least 4 HTML/CSS tickets.
4. `examples.json`: three demo personas that exactly match the problem statement.
5. `insights.json`: 8 short practical career tips per role.
6. `prep-guides.json`: per role: typical interview rounds in India, top 10 topics, and resource IDs from skills.json.
7. `demo-cache.json`: pre generated AI responses for the three personas for every AI route (filled in Phase 10).

### C12. Engine (in /lib/engine, pure functions, every one unit tested with Vitest)

- `teamFit(profile, role)`
- `gradeTicket(result, hintsUsed)`
- `skillLevels(evidence, selfRatings)`
- `hireReadiness(levels, role)`
- `gaps(levels, role)`
- `planSprints(gaps, hoursPerWeek, targetWeeks)`
- `groupPhases(sprints)`
- `rewards`
- `nextBestAction(state)`

### C13. AI layer (in /lib/ai)

- One function per AI task, each with a Zod schema and a system prompt in `/lib/ai/prompts.ts`.
- Cache AI responses in localStorage keyed by a hash of the input.
- If Gemini fails for one of the three example personas, use `demo-cache.json` automatically. For other users show a friendly error with Retry.
- Add simple throttling so the free tier rate limits are respected.

### C14. Definition of Done (every feature)

A feature is done only when it:
1. Works on the deployed Vercel URL.
2. Has loading, empty and error states.
3. Has at least one automated test (unit or end to end).
4. Shows a "How the AI decided" panel if AI is involved.
5. Maps to a named item in the README coverage table.

---

## PART D. BUILD PHASES

Phase 0 through Phase 10 and RUBRIC GATE per `SPEC.md` specification.
