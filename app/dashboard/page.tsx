"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  Download,
  Flame,
  MapPin,
  Target,
  Zap,
} from "lucide-react";
import { ROLE_MAP, ROLES, SKILL_MAP } from "@/lib/data";
import { downloadSprintRetroPng } from "@/lib/export/retroPng";
import {
  computeCareerLadder,
  computeStreak,
  gaps,
  hireReadiness,
  nextBestAction,
  skillLevels,
  totalXP,
} from "@/lib/engine";
import { useDayOneStore } from "@/lib/store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { JourneyMapSvg } from "@/components/dashboard/JourneyMapSvg";
import { ReadinessLineChart } from "@/components/dashboard/ReadinessLineChart";
import { PersonaAvatar } from "@/components/ai/PersonaAvatar";

export default function DashboardPage() {
  const profile = useDayOneStore((s) => s.profile);
  const ticketEvidence = useDayOneStore((s) => s.ticketEvidence);
  const proofChecks = useDayOneStore((s) => s.proofChecks);
  const rotationSummary = useDayOneStore((s) => s.rotationSummary);
  const lastReviewSummary = useDayOneStore((s) => s.lastReviewSummary);
  const sprints = useDayOneStore((s) => s.sprints);
  const currentSprintNumber = useDayOneStore((s) => s.currentSprintNumber);
  const lastStandupDate = useDayOneStore((s) => s.lastStandupDate);
  const xpEvents = useDayOneStore((s) => s.xpEvents);
  const activityDates = useDayOneStore((s) => s.activityDates);
  const projects = useDayOneStore((s) => s.projects);
  const messages = useDayOneStore((s) => s.messages);
  const readinessHistory = useDayOneStore((s) => s.readinessHistory);
  const promotionInterviewPassed = useDayOneStore(
    (s) => s.promotionInterviewPassed
  );

  const todayIso = new Date().toISOString().slice(0, 10);

  const resolvedRoleId = useMemo(() => {
    if (profile && profile.goalRoleId !== "not_sure" && ROLE_MAP[profile.goalRoleId]) {
      return profile.goalRoleId;
    }
    if (rotationSummary?.recommendedRoleIds[0] && ROLE_MAP[rotationSummary.recommendedRoleIds[0]]) {
      return rotationSummary.recommendedRoleIds[0];
    }
    return ROLES[0]!.id;
  }, [profile, rotationSummary]);

  const role = ROLE_MAP[resolvedRoleId]!;

  const levels = useMemo(
    () =>
      skillLevels(
        Object.values(ticketEvidence),
        profile?.selfRatings ?? {},
        Object.keys(SKILL_MAP),
        proofChecks
      ),
    [ticketEvidence, profile?.selfRatings, proofChecks]
  );

  const readiness = useMemo(() => hireReadiness(levels, role), [levels, role]);
  const roleGaps = useMemo(() => gaps(levels, role, SKILL_MAP), [levels, role]);

  const passedTickets = Object.values(ticketEvidence).filter(
    (e) => e.score >= 0.7
  );
  const approvedProjects = projects.filter((p) => p.status === "approved");
  const ladder = computeCareerLadder(
    readiness,
    passedTickets.length,
    approvedProjects.length,
    promotionInterviewPassed,
    profile?.goalRoleId === "not_sure" && !rotationSummary ? undefined : role.title
  );

  const xp = totalXP(xpEvents);
  const streak = computeStreak(
    activityDates,
    todayIso,
    profile?.examMode ?? false
  );

  const nextAction = nextBestAction({
    profile,
    hasRotationResult: Boolean(rotationSummary),
    hasPerformanceReview: Boolean(lastReviewSummary),
    sprints,
    currentSprintNumber,
    lastStandupDate,
    todayIso,
  });

  if (!profile) {
    return (
      <Card>
        <CardContent className="py-12 text-center space-y-4">
          <h1 className="text-2xl font-bold text-zinc-950">
            Welcome to DayOne Labs
          </h1>
          <p className="text-sm text-zinc-600 max-w-md mx-auto">
            Complete the 3-minute onboarding or try an Example student profile
            from the landing page to unlock your dashboard.
          </p>
          <div className="flex justify-center gap-3">
            <Link href="/join">
              <Button>Join DayOne Labs</Button>
            </Link>
            <Link href="/">
              <Button variant="outline">Back to Landing</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  const totalSprintItems = sprints.reduce((s, sp) => s + sp.items.length, 0);
  const doneSprintItems = sprints.reduce(
    (s, sp) => s + sp.items.filter((i) => i.status === "done").length,
    0
  );
  const doneHours = sprints.reduce(
    (s, sp) =>
      s +
      sp.items
        .filter((i) => i.status === "done")
        .reduce((a, b) => a + b.hours, 0),
    0
  );

  const initials = profile.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const kudosMessages = messages.filter((m) => m.channel === "kudos").slice(-3);
  const completedDemoDays = sprints.filter((sp) => sp.demoDay.completed);

  return (
    <div className="space-y-6">
      {/* Three Questions Header — Unified Split Command Strip */}
      <div className="grid rounded-xl border border-[#dedad0] bg-white divide-y md:divide-y-0 md:divide-x divide-[#e5e2da] md:grid-cols-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)] overflow-hidden">
        <div className="p-5 flex flex-col justify-between space-y-3">
          <div>
            <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              <MapPin className="h-3.5 w-3.5 text-indigo-700" aria-hidden="true" />
              Where you stand
            </div>
            <h2 className="mt-1 text-lg font-bold tracking-tight text-zinc-950">
              {ladder.displayTitle}
            </h2>
          </div>
          <div className="space-y-1">
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-3xl font-bold tabular-nums text-indigo-700">
                {readiness}%
              </span>
              <span className="text-xs text-zinc-600">Hire Readiness</span>
            </div>
            <p className="text-xs text-zinc-600">
              {passedTickets.length} verified ticket(s) · {proofChecks.filter((p) => p.passed).length} proof check(s)
            </p>
          </div>
        </div>

        <div className="p-5 flex flex-col justify-between space-y-3">
          <div>
            <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              <Target className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              Where you&apos;re going
            </div>
            <h2 className="mt-1 text-lg font-bold tracking-tight text-zinc-950">
              {profile.goalRoleId === "not_sure" && !rotationSummary
                ? "Exploring Paths"
                : role.title}
            </h2>
          </div>
          <div className="space-y-1">
            <div className="font-mono text-sm font-semibold text-zinc-900">
              {sprints.length > 0
                ? `${doneSprintItems} / ${totalSprintItems} sprint items done`
                : `${profile.hoursPerWeek}h/week · ${profile.targetWeeks} weeks`}
            </div>
            <p className="text-xs text-zinc-600">
              {profile.examMode
                ? "Exam Mode active — gentle load & streak paused safely"
                : `Sprint ${currentSprintNumber} active`}
            </p>
          </div>
        </div>

        <div className="p-5 bg-amber-50/45 flex flex-col justify-between space-y-3">
          <div>
            <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-800">
              <Zap className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
              What&apos;s next
            </div>
            <h2 className="mt-1 text-base font-bold tracking-tight text-zinc-950">
              {nextAction.title}
            </h2>
            <p className="mt-1 text-xs text-zinc-700 line-clamp-2">
              {nextAction.description}
            </p>
          </div>
          <Link href={nextAction.href}>
            <Button variant="amber" size="sm" className="gap-1.5 w-full">
              {nextAction.ctaLabel}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Journey Map SVG */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Compass className="h-4 w-4 text-indigo-700" aria-hidden="true" />
              Career Journey Map
            </CardTitle>
            <Badge variant="outline">
              {totalSprintItems > 0
                ? `${Math.round((doneSprintItems / totalSprintItems) * 100)}% complete`
                : "Build your Sprint Plan to plot milestones"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <JourneyMapSvg
            initials={initials}
            avatarColor={profile.avatarColor}
            targetRoleTitle={role.title}
            sprints={sprints}
          />
        </CardContent>
      </Card>

      {/* Readiness History + Verified Skills vs Targets */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Readiness History</CardTitle>
          </CardHeader>
          <CardContent>
            <ReadinessLineChart history={readinessHistory} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              Verified Skills vs Target ({role.title})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {roleGaps.slice(0, 6).map((g) => (
              <div key={g.skillId} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-zinc-800">
                    {g.skillName}
                  </span>
                  <span className="text-zinc-600">
                    Verified {g.verified} / Target {g.target}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-200">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-all"
                    style={{
                      width: `${Math.min(100, Math.round((g.verified / Math.max(1, g.target)) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Weekly Activity, XP/Streak, Milestones, Kudos */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Learning Activity</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-zinc-600">Items shipped</span>
              <strong>{doneSprintItems}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-600">Tickets passed</span>
              <strong>{passedTickets.length}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-600">Verified hours</span>
              <strong>{doneHours}h</strong>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Growth &amp; Streak</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-zinc-600">
                <Award className="h-4 w-4 text-indigo-700" />
                Total XP
              </span>
              <strong>{xp} XP</strong>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-zinc-600">
                <Flame className="h-4 w-4 text-amber-600" />
                Streak
              </span>
              <strong>
                {streak.currentStreak} day(s)
                {profile.examMode ? " (Paused)" : ""}
              </strong>
            </div>
            <div className="flex justify-between text-xs text-zinc-500">
              <span>Monthly rest days used</span>
              <span>{streak.restDaysUsedThisMonth} / 2 free</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Completed Milestones</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {completedDemoDays.length === 0 && passedTickets.length === 0 ? (
              <p className="text-xs text-zinc-500">
                Ship your first ticket or complete a Demo Day to record your
                first milestone!
              </p>
            ) : (
              <ul className="space-y-1.5 text-xs text-zinc-700">
                {completedDemoDays.slice(-2).map((d) => (
                  <li key={d.sprint} className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>Sprint {d.sprint}: {d.demoDay.title}</span>
                  </li>
                ))}
                {passedTickets.slice(-3).map((t) => (
                  <li key={t.ticketId} className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                    <span>
                      Shipped {t.ticketId} ({Math.round(t.score * 100)}%)
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Kudos + Weekly Retro */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-base">Recent Kudos</CardTitle>
            <Link
              href="/channels/kudos"
              className="text-xs font-medium text-indigo-700 hover:underline"
            >
              Open #kudos
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {kudosMessages.length === 0 ? (
              <p className="text-xs text-zinc-500">
                Your teammates post specific shoutouts in #kudos whenever you
                ship tickets or hit milestones.
              </p>
            ) : (
              kudosMessages.map((m) => (
                <div
                  key={m.id}
                  className="flex items-start gap-2.5 rounded-xl bg-zinc-50 p-3 text-xs"
                >
                  <PersonaAvatar
                    persona={
                      m.sender === "arjun" || m.sender === "riya"
                        ? m.sender
                        : "meera"
                    }
                    size="sm"
                  />
                  <p className="text-zinc-800">{m.text}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card id="weekly-retro-card">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-base">Weekly Sprint Retro</CardTitle>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                downloadSprintRetroPng({
                  studentName: profile.name,
                  title: ladder.displayTitle,
                  roleTitle: role.title,
                  itemsShipped: doneSprintItems + passedTickets.length,
                  hoursLogged: doneHours,
                  readiness,
                  xp,
                  streakDays: streak.currentStreak,
                })
              }
              className="gap-1.5"
            >
              <Download className="h-3.5 w-3.5" />
              PNG (1080x1350)
            </Button>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-zinc-700">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-zinc-50 p-2.5">
                <div className="text-zinc-500">Items &amp; Tickets</div>
                <div className="text-base font-bold text-zinc-950">
                  {doneSprintItems + passedTickets.length}
                </div>
              </div>
              <div className="rounded-xl bg-zinc-50 p-2.5">
                <div className="text-zinc-500">Hire Readiness</div>
                <div className="text-base font-bold text-emerald-700">
                  {readiness}%
                </div>
              </div>
            </div>
            <p className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-3 text-indigo-950">
              <strong>Meera:</strong> &ldquo;Steady progress beats cramming—you logged{" "}
              {doneHours}h of focused practice and kept your momentum going.&rdquo;
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
