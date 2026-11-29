"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  FolderKanban,
  MapPin,
  Sparkles,
  Terminal,
} from "lucide-react";
import { EXAMPLES } from "@/lib/data";
import { useDayOneStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
    <div className="min-h-screen bg-[#fafaf9] text-zinc-900">
      <header className="border-b border-zinc-200/80 bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-700 text-sm font-bold text-white">
              D1
            </span>
            <div>
              <span className="text-base font-bold tracking-tight text-zinc-950">
                DayOne
              </span>
              <span className="ml-2 hidden sm:inline text-xs font-medium text-zinc-500">
                DayOne Labs
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/explore"
              className="text-sm font-medium text-zinc-600 hover:text-zinc-950 hidden sm:inline"
            >
              Explore 12 Roles
            </Link>
            <Link href="/join">
              <Button size="sm">Join DayOne Labs</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 space-y-16">
        {/* Hero */}
        <section className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 space-y-6">
            <Badge variant="indigo" className="gap-1.5 px-3 py-1">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Simulated Tech Company for Students & Fresh Graduates
            </Badge>

            <h1 className="text-4xl font-bold tracking-tight text-zinc-950 sm:text-5xl leading-[1.12]">
              Don&apos;t plan your career.{" "}
              <span className="text-indigo-700">Start working in it.</span>
            </h1>

            <p className="text-lg text-zinc-600 leading-relaxed max-w-2xl">
              Join <strong>DayOne Labs</strong> as an Intern. Try real tickets
              across 9 engineering and product teams with live automated tests, get
              Socratic reviews from senior teammates, and turn verified skill
              gaps into adaptive weekly sprints.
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

            <div className="pt-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2.5">
                Or test instantly with a sample student profile:
              </p>
              <div className="flex flex-wrap gap-2.5">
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

          <div className="lg:col-span-5">
            <Card className="border-indigo-100 bg-white shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">
                  Meet Your DayOne Labs Teammates
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start gap-3 rounded-xl bg-zinc-50 p-3">
                  <PersonaAvatar persona="meera" />
                  <div>
                    <div className="text-sm font-semibold text-zinc-900">
                      Meera • Engineering Manager
                    </div>
                    <p className="text-xs text-zinc-600 mt-0.5">
                      Assigns tickets, runs daily standups, writes performance
                      reviews, and replans sprints when exam weeks hit.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-xl bg-zinc-50 p-3">
                  <PersonaAvatar persona="arjun" />
                  <div>
                    <div className="text-sm font-semibold text-zinc-900">
                      Arjun • Senior Engineer
                    </div>
                    <p className="text-xs text-zinc-600 mt-0.5">
                      Gives Socratic hints when tests fail and reviews your
                      code like a real pull request—never spoiling the answer.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-xl bg-zinc-50 p-3">
                  <PersonaAvatar persona="riya" />
                  <div>
                    <div className="text-sm font-semibold text-zinc-900">
                      Riya • Talent Partner
                    </div>
                    <p className="text-xs text-zinc-600 mt-0.5">
                      Matches your ticket evidence to roles, runs mock &amp;
                      promotion interviews, and coaches you anytime.
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-900 flex items-center gap-2">
                  <Terminal className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                  <span>
                    <strong>Hybrid Engine:</strong> AI plays the people.
                    Deterministic code grades tests and keeps the math honest.
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Three Questions */}
        <section aria-labelledby="three-questions-heading" className="space-y-6">
          <div className="max-w-2xl">
            <h2
              id="three-questions-heading"
              className="text-2xl font-bold tracking-tight text-zinc-950"
            >
              Clarity on every screen
            </h2>
            <p className="mt-1 text-sm text-zinc-600">
              Instead of static roadmaps and scattered tutorials, DayOne answers
              the three questions every student actually asks:
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            <Card>
              <CardHeader>
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 mb-2">
                  <MapPin className="h-5 w-5" aria-hidden="true" />
                </div>
                <CardTitle>1. Where do I stand?</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-zinc-600 space-y-2">
                <p>
                  Prove your skills on live Python, SQL, JavaScript, and HTML/CSS
                  tickets instead of guessing from self-ratings.
                </p>
                <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Verified Hire Readiness &amp; Gap Snapshot
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700 mb-2">
                  <Compass className="h-5 w-5" aria-hidden="true" />
                </div>
                <CardTitle>2. Where do I want to go?</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-zinc-600 space-y-2">
                <p>
                  Rotate through top-fit teams in Rotation Week, test real day-1
                  tasks, and get a grounded Career Snapshot across 12 roles.
                </p>
                <div className="flex items-center gap-1.5 text-xs font-medium text-indigo-700">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  40% Performance + 35% Enjoyment + 25% Fit
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 mb-2">
                  <FolderKanban className="h-5 w-5" aria-hidden="true" />
                </div>
                <CardTitle>3. What do I do next?</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-zinc-600 space-y-2">
                <p>
                  Get a prerequisite-ordered Sprint Plan that fits your weekly
                  hours, adapts in daily standups, and builds real projects.
                </p>
                <div className="flex items-center gap-1.5 text-xs font-medium text-amber-700">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  One Next Best Action at a time
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Sample Personas */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-zinc-950">
            Built for every starting point
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            {EXAMPLES.map((ex, idx) => (
              <Card key={ex.id} className="flex flex-col justify-between">
                <CardHeader className="pb-2">
                  <Badge variant="outline" className="w-fit mb-1">
                    Scenario {idx + 1}
                  </Badge>
                  <CardTitle className="text-base">{ex.label}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-zinc-600">{ex.description}</p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => handleTryExample(ex.id)}
                  >
                    Try Example {idx + 1}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-zinc-200 bg-white py-6 text-center text-xs text-zinc-500">
        DayOne Labs is a fictional simulated engineering company for career
        practice. Built with Next.js, TypeScript, Gemini, Pyodide, and sql.js.
      </footer>
    </div>
  );
}
