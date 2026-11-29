"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  GitBranch,
  Terminal,
} from "lucide-react";
import { EXAMPLES } from "@/lib/data";
import { useDayOneStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { PersonaAvatar } from "@/components/ai/PersonaAvatar";
import type { ExampleScenario } from "@/lib/types";

const TOUR_READY = true;

export default function LandingPage() {
  const router = useRouter();
  const loadExample = useDayOneStore((s) => s.loadExample);
  const setTourStep = useDayOneStore((s) => s.setTourStep);

  const handleTryExample = (id: ExampleScenario["id"]) => {
    setTourStep(null);
    loadExample(id, false);
    router.push("/channels/welcome");
  };

  const handleStartTour = () => {
    loadExample("example_1", true);
    setTourStep(0);
    router.push("/join");
  };

  return (
    <div className="min-h-screen bg-[#f7f6f2] text-zinc-900">
      <header className="border-b border-[#e3e0d8] bg-white/95">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-indigo-700 font-mono text-xs font-bold text-white">
              D1
            </span>
            <div className="flex items-baseline gap-2.5">
              <span className="text-sm font-bold tracking-tight text-zinc-950">
                DayOne
              </span>
              <span className="hidden sm:inline font-mono text-[11px] text-zinc-500">
                dayone-labs.internal
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/explore"
              className="text-sm font-medium text-zinc-600 hover:text-zinc-950 hidden sm:inline"
            >
              Explore Career Paths
            </Link>
            <Link href="/join">
              <Button size="sm">Join DayOne Labs</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 space-y-14">
        {/* Hero Split Workbench */}
        <section className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6 space-y-5">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-widest text-indigo-700">
              DAYONE LABS · INTERNSHIP WORKBENCH
            </div>

            <h1 className="text-4xl font-bold tracking-tight text-zinc-950 sm:text-5xl leading-[1.08]">
              Don&apos;t plan your career.{" "}
              <span className="text-indigo-700">Start working in it.</span>
            </h1>

            <p className="text-base sm:text-lg text-zinc-600 leading-relaxed max-w-xl">
              Join <strong>DayOne Labs</strong> as an Intern. Ship real engineering
              tickets tested in your browser, get Socratic code reviews from senior
              teammates, and turn verified skill gaps into weekly sprints.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href="/join">
                <Button size="lg" className="gap-2">
                  Join DayOne Labs
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>

              {TOUR_READY && (
                <Button variant="amber" size="lg" onClick={handleStartTour}>
                  For Judges: 3 minute tour
                </Button>
              )}
            </div>

            <div className="pt-2 border-t border-[#e3e0d8]">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-2.5">
                Quick launch a student scenario
              </p>
              <div className="flex flex-wrap gap-2">
                {EXAMPLES.map((ex, idx) => (
                  <Button
                    key={ex.id}
                    variant="outline"
                    size="sm"
                    onClick={() => handleTryExample(ex.id)}
                  >
                    Try Example {idx + 1}
                  </Button>
                ))}
              </div>
            </div>
          </div>

          {/* Authentic Interactive Ticket + Review Preview */}
          <div className="lg:col-span-6">
            <div className="rounded-xl border border-zinc-800 bg-[#141518] text-zinc-100 shadow-xl overflow-hidden">
              <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-2.5 bg-[#1b1c20]">
                <div className="flex items-center gap-2 font-mono text-xs text-zinc-300">
                  <GitBranch className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
                  <span>DL-108 · metrics_query.sql</span>
                </div>
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-medium text-emerald-300 border border-emerald-500/30">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  SQLite WASM: Passed
                </span>
              </div>

              <div className="p-4 font-mono text-xs leading-relaxed text-zinc-300 bg-[#111215] border-b border-zinc-800 overflow-x-auto">
                <div>
                  <span className="text-indigo-400">SELECT</span> c.city,{" "}
                  <span className="text-indigo-400">COUNT</span>(*) AS active_pro
                </div>
                <div>
                  <span className="text-indigo-400">FROM</span> customers c
                </div>
                <div>
                  <span className="text-indigo-400">JOIN</span> subscriptions s{" "}
                  <span className="text-indigo-400">ON</span> s.customer_id = c.id
                </div>
                <div>
                  <span className="text-indigo-400">WHERE</span> s.plan = &apos;pro&apos;{" "}
                  <span className="text-indigo-400">AND</span> s.active = 1
                </div>
                <div>
                  <span className="text-indigo-400">GROUP BY</span> c.city{" "}
                  <span className="text-indigo-400">ORDER BY</span> active_pro{" "}
                  <span className="text-indigo-400">DESC</span>;
                </div>
              </div>

              <div className="p-4 space-y-3 bg-[#17181d]">
                <div className="flex items-start gap-3">
                  <PersonaAvatar persona="arjun" size="sm" />
                  <div className="min-w-0 flex-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white">
                        Arjun · Senior Engineer
                      </span>
                      <span className="font-mono text-[10px] text-emerald-400">
                        APPROVED · +20 XP
                      </span>
                    </div>
                    <p className="mt-0.5 text-zinc-300 leading-relaxed">
                      Clean inner join and grouping. SQL skill verified at Level 1.
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900/70 px-3 py-2 text-[11px] text-zinc-300">
                  <span className="flex items-center gap-1.5">
                    <Terminal className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                    <span>
                      <strong>Hybrid Engine:</strong> Real browser tests verify
                      skills; code enforces sprint math.
                    </span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Three Questions — Unified Architectural Ledger */}
        <section aria-labelledby="three-questions-heading" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e3e0d8] pb-3">
            <div>
              <h2
                id="three-questions-heading"
                className="text-xl font-bold tracking-tight text-zinc-950"
              >
                Clarity on every screen
              </h2>
              <p className="mt-0.5 text-sm text-zinc-600">
                Every view answers the three questions that move a student from
                confusion to shipped work:
              </p>
            </div>
          </div>

          <div className="grid rounded-xl border border-[#dedad0] bg-white divide-y md:divide-y-0 md:divide-x divide-[#e5e2da] md:grid-cols-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <div className="p-5 sm:p-6 space-y-2.5">
              <div className="font-mono text-xs font-semibold text-indigo-700">
                01 · VERIFIED BASELINE
              </div>
              <h3 className="text-base font-semibold text-zinc-950">
                1. Where do I stand?
              </h3>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Prove skills on live Python, SQL, JavaScript, and HTML/CSS
                tickets instead of relying on unverified self-ratings.
              </p>
            </div>

            <div className="p-5 sm:p-6 space-y-2.5">
              <div className="font-mono text-xs font-semibold text-amber-700">
                02 · ROTATION DISCOVERY
              </div>
              <h3 className="text-base font-semibold text-zinc-950">
                2. Where do I want to go?
              </h3>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Test real day-1 tickets across 9 engineering and product teams,
                combining execution with enjoyment before committing.
              </p>
            </div>

            <div className="p-5 sm:p-6 space-y-2.5">
              <div className="font-mono text-xs font-semibold text-emerald-700">
                03 · ADAPTIVE SPRINTS
              </div>
              <h3 className="text-base font-semibold text-zinc-950">
                3. What do I do next?
              </h3>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Follow prerequisite-ordered weekly sprints tailored to your
                hour budget that rebalance cleanly during exam weeks.
              </p>
            </div>
          </div>
        </section>

        {/* Teammates Directory + Sample Scenarios */}
        <section className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 rounded-xl border border-[#dedad0] bg-white p-5 space-y-4">
            <div>
              <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                Team Directory
              </div>
              <h2 className="mt-0.5 text-lg font-bold text-zinc-950">
                Three teammates with distinct roles
              </h2>
            </div>

            <div className="divide-y divide-zinc-100">
              <div className="flex items-start gap-3 py-3 first:pt-0">
                <PersonaAvatar persona="meera" size="sm" />
                <div>
                  <div className="text-sm font-semibold text-zinc-900">
                    Meera · Engineering Manager
                  </div>
                  <p className="text-xs text-zinc-600 mt-0.5">
                    Runs standups, writes performance reviews, plans sprints, and
                    approves intern promotions.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 py-3">
                <PersonaAvatar persona="arjun" size="sm" />
                <div>
                  <div className="text-sm font-semibold text-zinc-900">
                    Arjun · Senior Engineer
                  </div>
                  <p className="text-xs text-zinc-600 mt-0.5">
                    Gives Socratic hints without spoiling answers and conducts
                    pull-request code reviews.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 py-3 last:pb-0">
                <PersonaAvatar persona="riya" size="sm" />
                <div>
                  <div className="text-sm font-semibold text-zinc-900">
                    Riya · Talent Partner
                  </div>
                  <p className="text-xs text-zinc-600 mt-0.5">
                    Synthesizes Career Snapshots, scores mock interviews, and maps
                    job descriptions.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-xl border border-[#dedad0] bg-white p-5 space-y-4">
            <div>
              <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                Sample Student Profiles
              </div>
              <h2 className="mt-0.5 text-lg font-bold text-zinc-950">
                Test from three starting points
              </h2>
            </div>

            <div className="divide-y divide-zinc-100">
              {EXAMPLES.map((ex, idx) => (
                <div
                  key={ex.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-semibold text-indigo-700">
                        EXAMPLE {idx + 1}
                      </span>
                      <span className="text-sm font-semibold text-zinc-900">
                        {ex.label.replace(/^Example \d+:\s*/, "")}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-600">{ex.description}</p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="shrink-0"
                    onClick={() => handleTryExample(ex.id)}
                  >
                    Try Example {idx + 1}
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#e3e0d8] bg-white py-5 text-center text-xs text-zinc-500">
        DayOne Labs is a fictional simulated engineering company for career
        practice. Built with Next.js, TypeScript, Gemini, Pyodide, and sql.js.
      </footer>
    </div>
  );
}
