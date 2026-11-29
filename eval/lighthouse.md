# DayOne Lighthouse Audit Results

**Run date:** 2026-11-29  
**Tool:** Lighthouse CLI v13.6.0 (`npx lighthouse`, Chromium Headless, local `next start` build on `http://127.0.0.1:3005`)  
**Note:** The app has not yet been pushed to a live Vercel deployment URL (`https://YOUR-URL.vercel.app` is unconfigured), so these measurements are from the production Next.js build served locally.

## Category Scores

| Route | Performance | Accessibility | Best Practices | SEO |
|---|---|---|---|---|
| `/` (Landing page) | 83 | 93 | 100 | 100 |
| `/dashboard` (Workspace dashboard) | 84 | 100 | 100 | 100 |

## Core Web Vitals & Timing Metrics

| Route | First Contentful Paint (FCP) | Largest Contentful Paint (LCP) | Cumulative Layout Shift (CLS) | Total Blocking Time (TBT) |
|---|---|---|---|---|
| `/` | 0.8 s | 0.8 s | 0 | 700 ms |
| `/dashboard` | 0.8 s | 0.8 s | 0 | 630 ms |
