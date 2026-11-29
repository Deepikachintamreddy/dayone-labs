"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Award,
  CheckCircle2,
  FileCheck2,
  Flame,
  Lightbulb,
  Printer,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { INSIGHTS, ROLE_MAP, ROLES, SKILL_MAP } from "@/lib/data";
import {
  computeCareerLadder,
  computeStreak,
  evaluateBadges,
  hireReadiness,
  skillLevels,
  totalXP,
} from "@/lib/engine";
import { useDayOneStore } from "@/lib/store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { BadgeId } from "@/lib/types";

const BADGE_META: Record<BadgeId, { label: string; desc: string }> = {
  first_pr: { label: "First PR", desc: "Passed your first live ticket" },
  hidden_strength: {
    label: "Hidden Strength",
    desc: "Proved a skill level above your self-rating",
  },
  comeback: {
    label: "Comeback",
    desc: "Returned after 3+ inactive days",
  },
  sprint_finisher: {
    label: "Sprint Finisher",
    desc: "Completed a Sprint Demo Day",
  },
  halfway_there: {
    label: "Halfway There",
    desc: "Reached 50% verified Hire Readiness",
  },
  promotion: {
    label: "Promotion",
    desc: "Advanced beyond Intern on the ladder",
  },
  interview_ready: {
    label: "Interview Ready",
    desc: "Scored 7+/10 on 3+ interview answers",
  },
};

export default function ProfilePage() {
  const profile = useDayOneStore((s) => s.profile);
  const ticketEvidence = useDayOneStore((s) => s.ticketEvidence);
  const proofChecks = useDayOneStore((s) => s.proofChecks);
  const sprints = useDayOneStore((s) => s.sprints);
  const xpEvents = useDayOneStore((s) => s.xpEvents);
  const activityDates = useDayOneStore((s) => s.activityDates);
  const unlockedInsightIds = useDayOneStore((s) => s.unlockedInsightIds);
  const projects = useDayOneStore((s) => s.projects);
  const promotionInterviewPassed = useDayOneStore(
    (s) => s.promotionInterviewPassed
  );
  const interviewHighScoresCount = useDayOneStore(
    (s) => s.interviewHighScoresCount
  );
  const soundEnabled = useDayOneStore((s) => s.soundEnabled);

  const updateProfile = useDayOneStore((s) => s.updateProfile);
  const setSoundEnabled = useDayOneStore((s) => s.setSoundEnabled);

  const [flippedInsights, setFlippedInsights] = useState<Record<string, boolean>>({});

  const role =
    profile && profile.goalRoleId !== "not_sure" && ROLE_MAP[profile.goalRoleId]
      ? ROLE_MAP[profile.goalRoleId]!
      : ROLES[0]!;

  const evidenceList = Object.values(ticketEvidence);
  const passedTickets = evidenceList.filter((e) => e.score >= 0.7);
  const levels = useMemo(
    () =>
      skillLevels(
        evidenceList,
        profile?.selfRatings ?? {},
        Object.keys(SKILL_MAP),
        proofChecks
      ),
    [evidenceList, profile?.selfRatings, proofChecks]
  );

  const readiness = hireReadiness(levels, role);
  const approvedProjects = projects.filter((p) => p.status === "approved");
  const ladder = computeCareerLadder(
    readiness,
    passedTickets.length,
    approvedProjects.length,
    promotionInterviewPassed,
    role.title
  );

  const xp = totalXP(xpEvents);
  const streak = computeStreak(
    activityDates,
    new Date().toISOString().slice(0, 10),
    profile?.examMode ?? false
  );

  const earnedBadges = evaluateBadges({
    passedTicketsCount: passedTickets.length,
    hasHiddenStrength: xpEvents.some((e) => e.type === "hidden_strength"),
    hasComeback: xpEvents.some((e) => e.type === "comeback"),
    completedSprintsCount: sprints.filter((s) => s.demoDay.completed).length,
    readiness,
    tier: ladder.tier,
    interviewHighScoresCount,
  });

  if (!profile) {
    return (
      <Card>
        <CardContent className="py-10 text-center space-y-4">
          <h1 className="text-xl font-bold text-zinc-950">Profile &amp; Skill Record</h1>
          <p className="text-sm text-zinc-600">
            Join DayOne Labs to build your verified skill profile.
          </p>
          <Link href="/join">
            <Button>Join DayOne Labs</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const verifiedSkills = Object.values(levels).filter((l) => l.verifiedLevel > 0);
  const unlockedInsights = INSIGHTS.filter((i) =>
    unlockedInsightIds.includes(i.id)
  );
  const initials = profile.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-6">
      {/* Profile Header */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-6">
          <div className="flex items-center gap-4">
            <div
              className="flex h-16 w-16 items-center justify-center rounded-full text-xl font-bold text-white"
              style={{ backgroundColor: profile.avatarColor }}
            >
              {initials}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold text-zinc-950">
                  {profile.name}
                </h1>
                <Badge variant="indigo">{ladder.displayTitle}</Badge>
              </div>
              <p className="text-sm text-zinc-600">
                {profile.degree} {profile.branch} • {profile.year}
                {profile.college ? ` • ${profile.college}` : ""}
              </p>
              <div className="flex flex-wrap items-center gap-3 mt-2 text-xs font-semibold">
                <span className="inline-flex items-center gap-1 text-indigo-700">
                  <Sparkles className="h-3.5 w-3.5" />
                  {xp} XP
                </span>
                <span className="inline-flex items-center gap-1 text-amber-700">
                  <Flame className="h-3.5 w-3.5" />
                  {streak.currentStreak}d streak
                  {profile.examMode ? " (Exam Mode Paused)" : ""}
                </span>
                <span className="text-emerald-700">
                  {readiness}% Hire Readiness ({role.title})
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="gap-1.5"
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4" />
              ) : (
                <VolumeX className="h-4 w-4" />
              )}
              Sound: {soundEnabled ? "On" : "Off"}
            </Button>

            <Button
              variant={profile.examMode ? "amber" : "outline"}
              size="sm"
              onClick={() =>
                updateProfile({
                  examMode: !profile.examMode,
                  examModeSince: !profile.examMode
                    ? new Date().toISOString()
                    : undefined,
                })
              }
            >
              {profile.examMode ? "Exam Mode: On" : "Enable Exam Mode"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Badges */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Award className="h-4 w-4 text-amber-600" />
            Badges ({earnedBadges.length} / {Object.keys(BADGE_META).length})
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {(Object.keys(BADGE_META) as BadgeId[]).map((bid) => {
            const earned = earnedBadges.includes(bid);
            const meta = BADGE_META[bid];
            return (
              <div
                key={bid}
                className={
                  earned
                    ? "rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs"
                    : "rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-xs opacity-65"
                }
              >
                <div className="flex items-center justify-between font-semibold text-zinc-900">
                  <span>{meta.label}</span>
                  {earned && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                </div>
                <p className="mt-1 text-zinc-600">{meta.desc}</p>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Insight Cards */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Lightbulb className="h-4 w-4 text-amber-500" />
            Collected Career Insight Cards ({unlockedInsights.length} /{" "}
            {INSIGHTS.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {unlockedInsights.length === 0 ? (
            <p className="text-xs text-zinc-500">
              Insight cards flip open deterministically (25% chance) whenever you
              pass a ticket!
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {unlockedInsights.map((ins) => {
                const flipped = Boolean(flippedInsights[ins.id]);
                return (
                  <button
                    key={ins.id}
                    type="button"
                    onClick={() =>
                      setFlippedInsights((p) => ({
                        ...p,
                        [ins.id]: !p[ins.id],
                      }))
                    }
                    className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 text-left transition-colors hover:bg-amber-50 cursor-pointer"
                  >
                    <div className="text-xs font-bold text-amber-900">
                      {ins.title}
                    </div>
                    <p className="mt-1 text-xs text-zinc-700">
                      {flipped ? ins.body : "Tap card to reveal engineering takeaway"}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Verified Skill Record */}
      <Card className="border-indigo-200">
        <CardHeader className="pb-2 flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <Badge variant="outline" className="mb-1 gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-indigo-700" />
              Verified Skill Record
            </Badge>
            <CardTitle className="text-lg">
              Practice record from DayOne Labs, a learning simulation
            </CardTitle>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.print()}
            className="gap-1.5"
          >
            <Printer className="h-4 w-4" />
            Print Record
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-xs text-zinc-600">
            <strong>Notice:</strong> This document is a record of practice work
            completed in the DayOne Labs learning simulation. It is not an
            employment certificate or academic degree.
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Evidence-Verified Skills ({verifiedSkills.length})
            </div>
            {verifiedSkills.length === 0 ? (
              <p className="text-xs text-zinc-500">
                No verified skills recorded yet. Pass tickets or proof checks to
                populate your verified record.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {verifiedSkills.map((sk) => (
                  <Badge key={sk.skillId} variant="emerald" className="gap-1 py-1 px-2.5">
                    <FileCheck2 className="h-3.5 w-3.5" />
                    {SKILL_MAP[sk.skillId]?.name ?? sk.skillId} • Level{" "}
                    {sk.verifiedLevel}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Shipped Tickets ({passedTickets.length})
            </div>
            {passedTickets.length === 0 ? (
              <p className="text-xs text-zinc-500">No tickets shipped yet.</p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {passedTickets.map((t) => (
                  <div
                    key={t.ticketId}
                    className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs flex items-center justify-between"
                  >
                    <span className="font-semibold text-zinc-900">
                      {t.ticketId} (Level {t.level})
                    </span>
                    <span className="text-emerald-700 font-medium">
                      {Math.round(t.score * 100)}% •{" "}
                      {(t.passedAt ?? t.lastAttemptAt).slice(0, 10)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {approvedProjects.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Approved Projects ({approvedProjects.length})
              </div>
              <div className="space-y-2">
                {approvedProjects.map((p) => (
                  <div
                    key={p.projectId}
                    className="rounded-xl border border-zinc-200 bg-white p-3 text-xs flex items-center justify-between"
                  >
                    <span className="font-semibold text-zinc-900">
                      {p.title}
                    </span>
                    {p.repoUrl && (
                      <a
                        href={p.repoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-indigo-700 hover:underline"
                      >
                        GitHub Repo
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
