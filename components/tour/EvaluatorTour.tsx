"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, Compass, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useDayOneStore } from "@/lib/store";

export interface TourStepDef {
  stepNumber: number;
  title: string;
  route: string;
  problemItem: string;
  description: string;
  openTicketId?: string;
  secondaryLink?: { href: string; label: string };
}

export const TOUR_STEPS: TourStepDef[] = [
  {
    stepNumber: 1,
    title: "Joining DayOne Labs",
    route: "/join",
    problemItem: "Deliverable 1: User Onboarding",
    description:
      "Covers Deliverable 1 (User Onboarding) by capturing a student's education, interests, self-rated skills, weekly hour budget, and goal in four calm steps.",
  },
  {
    stepNumber: 2,
    title: "Career Explorer & Career Snapshot",
    route: "/rotation",
    problemItem: "Mission 1 & 2, Deliverable 2, Example 1",
    description:
      "Covers Mission 1 & Deliverable 2 (Career Direction) by turning Rotation Week tryouts across 9 teams into ranked fitScore roles and an Example 1 Career Snapshot.",
    secondaryLink: { href: "/explore", label: "Open Career Explorer (9 teams)" },
  },
  {
    stepNumber: 3,
    title: "Tickets with Live Tests & Code Review",
    route: "/rotation",
    openTicketId: "DL-101",
    problemItem: "Mission 2 & Deliverable 3: Interactive Practice",
    description:
      "Covers Mission 2 & Deliverable 3 (Work Simulation) by executing real Python, SQL, JS, and HTML tests in the browser before Arjun grades code with Socratic hints.",
  },
  {
    stepNumber: 4,
    title: "Performance Review & Gap Snapshot",
    route: "/review",
    problemItem: "Mission 3, Deliverable 4 & Example 2",
    description:
      "Covers Mission 3 & Deliverable 4 (Skill & Gap Evaluation) by contrasting proven ticket levels against unverified self-ratings in a plain Gap Snapshot.",
  },
  {
    stepNumber: 5,
    title: "Sprint Plan & Plan at a Glance",
    route: "/board",
    problemItem: "Mission 4, Deliverable 5 & Example 3",
    description:
      "Covers Mission 4 & Deliverable 5 (Study Roadmap) with prerequisite-ordered weekly sprints, strict hour caps, Proof Checks, and a Plan at a glance table.",
  },
  {
    stepNumber: 6,
    title: "Progress Dashboard & Three Questions",
    route: "/dashboard",
    problemItem: "Mission 6 & Deliverable 7: Progress Tracking",
    description:
      "Covers Mission 6 & Deliverable 7 (Progress Tracking) by answering Where do I stand?, Where do I want to go?, and What do I do next? on one screen.",
  },
  {
    stepNumber: 7,
    title: "Standup Replan & Sprint Diff",
    route: "/channels/standup",
    problemItem: "Adaptability & Exam Mode",
    description:
      "Covers Adaptability and Exam Mode by translating blockers or reduced weekly hours in #standup into an approved Sprint Diff plan revision.",
  },
  {
    stepNumber: 8,
    title: "Interview Practice, Kudos & Promotion",
    route: "/interview",
    problemItem: "Mission 7, Encouragement & Innovation",
    description:
      "Covers Mission 7 and Innovation by pairing rubric-scored mock interviews and an India Prep Guide with evidence-backed kudos and intern promotions.",
    secondaryLink: { href: "/channels/kudos", label: "See #kudos & Promotions" },
  },
];

export function EvaluatorTour() {
  const router = useRouter();
  const pathname = usePathname();
  const tourStep = useDayOneStore((s) => s.tourStep);
  const setTourStep = useDayOneStore((s) => s.setTourStep);
  const setOpenTicketId = useDayOneStore((s) => s.setOpenTicketId);

  const current =
    tourStep !== null && tourStep >= 0 && tourStep < TOUR_STEPS.length
      ? TOUR_STEPS[tourStep]
      : null;

  useEffect(() => {
    if (!current) return;
    if (pathname !== current.route) {
      router.push(current.route);
    }
    if (current.openTicketId) {
      setOpenTicketId(current.openTicketId);
    } else {
      setOpenTicketId(null);
    }
  }, [current, pathname, router, setOpenTicketId]);

  useEffect(() => {
    if (!current) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenTicketId(null);
        setTourStep(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [current, setOpenTicketId, setTourStep]);

  if (!current || tourStep === null) return null;

  const isFirst = tourStep === 0;
  const isLast = tourStep === TOUR_STEPS.length - 1;

  const handleClose = () => {
    setOpenTicketId(null);
    setTourStep(null);
  };

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-40 ring-4 ring-inset ring-amber-400/40 bg-zinc-950/10"
      />
      <aside
        aria-label="Evaluator 3 minute tour"
        className="fixed bottom-4 right-4 z-50 w-[min(430px,calc(100vw-2rem))] rounded-2xl border-2 border-amber-400 bg-white p-5 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="amber" className="gap-1">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              Evaluator Tour • Step {current.stepNumber} of {TOUR_STEPS.length}
            </Badge>
            <span className="text-[11px] font-semibold uppercase tracking-wide text-indigo-700">
              {current.problemItem}
            </span>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Skip tour"
            className="rounded-lg p-1 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <h2 className="mt-2.5 text-base font-bold text-zinc-950">
          {current.title}
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-zinc-700">
          {current.description}
        </p>

        {current.secondaryLink && (
          <div className="mt-2">
            <Link
              href={current.secondaryLink.href}
              className="text-xs font-semibold text-indigo-700 underline hover:text-indigo-900"
            >
              {current.secondaryLink.label} →
            </Link>
          </div>
        )}

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-zinc-100 pt-3">
          <Button
            size="sm"
            variant="ghost"
            onClick={handleClose}
          >
            Skip
          </Button>
          <div className="flex items-center gap-2">
            {!isFirst && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setTourStep(tourStep - 1)}
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Back
              </Button>
            )}
            {isLast ? (
              <Button size="sm" variant="emerald" onClick={handleClose}>
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Finish Tour
              </Button>
            ) : (
              <Button
                size="sm"
                variant="amber"
                onClick={() => setTourStep(tourStep + 1)}
              >
                Next
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
