"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Award, Flame, Menu } from "lucide-react";
import { ROLE_MAP, SKILLS } from "@/lib/data";
import {
  computeCareerLadder,
  computeStreak,
  hireReadiness,
  skillLevels,
  totalXP,
} from "@/lib/engine";
import { useDayOneStore } from "@/lib/store";
import { Badge } from "@/components/ui/badge";

export function HeaderBar({ onOpenMobile }: { onOpenMobile: () => void }) {
  const profile = useDayOneStore((s) => s.profile);
  const ticketEvidence = useDayOneStore((s) => s.ticketEvidence);
  const proofChecks = useDayOneStore((s) => s.proofChecks);
  const xpEvents = useDayOneStore((s) => s.xpEvents);
  const activityDates = useDayOneStore((s) => s.activityDates);
  const projects = useDayOneStore((s) => s.projects);
  const promotionInterviewPassed = useDayOneStore(
    (s) => s.promotionInterviewPassed
  );
  const [isDemoMode, setIsDemoMode] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/health")
      .then((res) => res.json())
      .then((data: { geminiConfigured?: boolean }) => {
        if (active) setIsDemoMode(data.geminiConfigured === false);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const xp = totalXP(xpEvents);
  const todayIso = new Date().toISOString().slice(0, 10);
  const streak = computeStreak(
    activityDates,
    todayIso,
    profile?.examMode ?? false
  );

  const role =
    profile && profile.goalRoleId !== "not_sure"
      ? ROLE_MAP[profile.goalRoleId]
      : undefined;

  const levels = skillLevels(
    Object.values(ticketEvidence),
    profile?.selfRatings ?? {},
    SKILLS.map((s) => s.id),
    proofChecks
  );
  const readiness = role ? hireReadiness(levels, role) : 0;
  const passedTickets = Object.values(ticketEvidence).filter(
    (e) => e.score >= 0.7
  ).length;
  const approvedProjects = projects.filter((p) => p.status === "approved").length;
  const ladder = computeCareerLadder(
    readiness,
    passedTickets,
    approvedProjects,
    promotionInterviewPassed,
    role?.title
  );

  const xpProgress = xp % 100;

  return (
    <header className="flex h-14 items-center justify-between border-b border-zinc-200 bg-white px-4 sm:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobile}
          aria-label="Open workspace navigation"
          className="rounded-lg p-2 text-zinc-600 hover:bg-zinc-100 lg:hidden cursor-pointer"
        >
          <Menu className="h-5 w-5" />
        </button>

        {profile ? (
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
              style={{ backgroundColor: profile.avatarColor || "#4f46e5" }}
            >
              {profile.name
                .split(" ")
                .map((n) => n[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-semibold text-zinc-900">
                  {profile.name}
                </span>
                <Badge variant="indigo" className="hidden sm:inline-flex">
                  {ladder.displayTitle}
                </Badge>
              </div>
              <div className="text-[11px] text-zinc-500 sm:hidden truncate">
                {ladder.displayTitle}
              </div>
            </div>
          </div>
        ) : (
          <span className="text-sm font-medium text-zinc-600">
            DayOne Labs • Guest Session
          </span>
        )}
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {isDemoMode && (
          <Link
            href="/settings#api-key"
            title="Free-tier API limit protection: Examples 1-3 work from cache; add GEMINI_API_KEY in .env.local for live custom inputs"
          >
            <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-900 px-1.5 text-[10px] sm:px-2.5 sm:text-xs hover:bg-amber-100">
              Demo Mode
            </Badge>
          </Link>
        )}
        <div className="flex items-center gap-2 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1">
          <Award className="h-3.5 w-3.5 text-indigo-700" aria-hidden="true" />
          <span className="font-mono text-xs font-semibold tabular-nums text-zinc-800">{xp} XP</span>
          <div className="hidden sm:block h-1.5 w-14 overflow-hidden rounded-full bg-zinc-200">
            <div
              className="h-full rounded-full bg-indigo-700"
              style={{ width: `${xpProgress}%` }}
            />
          </div>
        </div>

        <div
          className="flex items-center gap-1.5 rounded-md bg-amber-50 px-2.5 py-1 text-amber-800 border border-amber-200"
          title={
            profile?.examMode
              ? "Exam Mode active — streak paused safely"
              : `${streak.restDaysUsedThisMonth}/2 monthly rest days used`
          }
        >
          <Flame className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
          <span className="font-mono text-xs font-semibold tabular-nums">
            {streak.currentStreak}d
            {profile?.examMode ? " (Paused)" : ""}
          </span>
        </div>
      </div>
    </header>
  );
}
