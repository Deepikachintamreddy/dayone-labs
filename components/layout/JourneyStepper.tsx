"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check } from "lucide-react";
import { useDayOneStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const STEPS = [
  { id: "join", label: "Join", href: "/join" },
  { id: "explore", label: "Explore", href: "/explore" },
  { id: "rotation", label: "Rotation", href: "/rotation" },
  { id: "review", label: "Review", href: "/review" },
  { id: "sprint", label: "Sprint", href: "/board" },
  { id: "grow", label: "Grow", href: "/profile" },
] as const;

export function JourneyStepper() {
  const pathname = usePathname();
  const profile = useDayOneStore((s) => s.profile);
  const rotationSummary = useDayOneStore((s) => s.rotationSummary);
  const lastReviewSummary = useDayOneStore((s) => s.lastReviewSummary);
  const sprints = useDayOneStore((s) => s.sprints);
  const xpEvents = useDayOneStore((s) => s.xpEvents);

  const completed: Record<(typeof STEPS)[number]["id"], boolean> = {
    join: Boolean(profile),
    explore: Boolean(profile && profile.goalRoleId !== "not_sure") || Boolean(rotationSummary),
    rotation: Boolean(rotationSummary),
    review: Boolean(lastReviewSummary),
    sprint: sprints.length > 0,
    grow: xpEvents.length > 0,
  };

  const completedCount = Object.values(completed).filter(Boolean).length;
  const activeIndex = Math.max(
    0,
    STEPS.findIndex((st) => pathname.startsWith(st.href))
  );

  return (
    <div className="border-b border-zinc-200 bg-white/95 px-4 py-2.5 sm:px-6">
      {/* Desktop stepper */}
      <nav
        aria-label="Career journey progress"
        className="hidden md:flex items-center justify-between gap-2 max-w-5xl"
      >
        {STEPS.map((step, idx) => {
          const isDone = completed[step.id];
          const isCurrent = pathname.startsWith(step.href);
          return (
            <div key={step.id} className="flex flex-1 items-center gap-2">
              <Link
                href={step.href}
                className={cn(
                  "flex items-center gap-2 rounded-xl px-2.5 py-1 text-xs font-medium transition-colors",
                  isCurrent
                    ? "bg-indigo-50 text-indigo-800 ring-1 ring-indigo-200"
                    : isDone
                    ? "text-emerald-700 hover:bg-emerald-50"
                    : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800"
                )}
              >
                <span
                  className={cn(
                    "inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-semibold",
                    isDone
                      ? "bg-emerald-600 text-white"
                      : isCurrent
                      ? "bg-indigo-700 text-white"
                      : "bg-zinc-200 text-zinc-700"
                  )}
                >
                  {isDone ? <Check className="h-3 w-3" aria-hidden="true" /> : idx + 1}
                </span>
                <span>{step.label}</span>
              </Link>
              {idx < STEPS.length - 1 && (
                <div
                  className={cn(
                    "h-px flex-1",
                    isDone ? "bg-emerald-300" : "bg-zinc-200"
                  )}
                />
              )}
            </div>
          );
        })}
      </nav>

      {/* Mobile compact progress bar */}
      <div className="flex md:hidden items-center justify-between gap-3">
        <span className="text-xs font-medium text-zinc-700">
          Journey: <span className="text-indigo-700">{STEPS[activeIndex]?.label ?? "Workspace"}</span>
        </span>
        <div className="flex flex-1 items-center gap-2 max-w-[180px]">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-200">
            <div
              className="h-full rounded-full bg-indigo-700 transition-all"
              style={{ width: `${Math.round((completedCount / STEPS.length) * 100)}%` }}
            />
          </div>
          <span className="text-[11px] font-medium text-zinc-500">
            {completedCount}/{STEPS.length}
          </span>
        </div>
      </div>
    </div>
  );
}
