# DayOne

> "Don't plan your career. Start working in it."

DayOne Labs is a simulated tech company where students and fresh graduates prove their skills on live-tested tickets, receive Socratic code reviews from AI teammates (Meera, Arjun, and Riya), discover their best-fit career path, and execute adaptive weekly sprints.

## Architecture

- **Hybrid Engine**: Deterministic code (`lib/engine/`) owns skill graphs, prerequisites, ticket grading, skill levels, Hire Readiness, gap math, sprint packing, XP, and promotions. Gemini (`lib/ai/`) owns persona reasoning, hints, code reviews, match explanations, and standup coaching with Zod validation.
- **Browser Runners**: Pyodide, sql.js, sandboxed JS Web Worker, and sandboxed HTML/CSS iframe (wired in Phase 2).

## Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

## Verification

- `npm test` — Vitest unit tests
- `npm run test:tickets` — Reference solution runner for all 49 tickets
- `npm run typecheck` — Strict TypeScript check
