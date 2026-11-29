"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Code2,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { ROLE_MAP, ROLES, SKILL_MAP, TICKETS } from "@/lib/data";
import {
  pickNextRotationTicket,
  selectRotationTeams,
} from "@/lib/engine";
import { useDayOneStore } from "@/lib/store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PersonaAvatar } from "@/components/ai/PersonaAvatar";
import { HowAiDecided } from "@/components/ai/HowAiDecided";
import { cn } from "@/lib/utils";
import type { AuditPayload, Ticket } from "@/lib/types";

const EMOJI_RATINGS = [
  { value: 1, emoji: "😫", label: "Not for me" },
  { value: 2, emoji: "😕", label: "A bit dry" },
  { value: 3, emoji: "😐", label: "Okay" },
  { value: 4, emoji: "🙂", label: "Enjoyed it" },
  { value: 5, emoji: "🤩", label: "Loved it!" },
] as const;

interface MatchApiResponse {
  data: {
    recommendedRoleIds: string[];
    whyYou: string;
    suggestedNextStep: string;
    recommendedSkillIds: string[];
    suggestedAction: string;
  };
  compositeScores: Array<{
    roleId: string;
    compositeScore: number;
    ticketPerformance: number;
    enjoymentScore: number;
    fitScore: number;
  }>;
  meta: AuditPayload;
}

function RotationInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const focusTeamId = searchParams.get("team");

  const profile = useDayOneStore((s) => s.profile);
  const activeExampleId = useDayOneStore((s) => s.activeExampleId);
  const ticketEvidence = useDayOneStore((s) => s.ticketEvidence);
  const rotationEnjoyment = useDayOneStore((s) => s.rotationEnjoyment);
  const rotationSummary = useDayOneStore((s) => s.rotationSummary);
  const setRotationEnjoyment = useDayOneStore((s) => s.setRotationEnjoyment);
  const setRotationSummary = useDayOneStore((s) => s.setRotationSummary);
  const setOpenTicketId = useDayOneStore((s) => s.setOpenTicketId);
  const updateProfile = useDayOneStore((s) => s.updateProfile);

  const [mode, setMode] = useState<"quick" | "full">("quick");
  const [matchLoading, setMatchLoading] = useState(false);
  const [matchError, setMatchError] = useState<string | null>(null);
  const [matchAudit, setMatchAudit] = useState<AuditPayload | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});

  const teamPlans = useMemo(
    () => selectRotationTeams(profile, ROLES, TICKETS, focusTeamId),
    [profile, focusTeamId]
  );

  // Compute tickets shown per team day
  const teamTicketsMap = useMemo(() => {
    const map: Record<string, Ticket[]> = {};
    const targetCount = mode === "quick" ? 1 : 3;

    teamPlans.forEach((team, teamIdx) => {
      const doneInTeam = Object.values(ticketEvidence).filter((ev) => {
        const t = TICKETS.find((tk) => tk.id === ev.ticketId);
        return t?.teamId === team.teamId;
      });
      const shown: Ticket[] = [];
      for (const ev of doneInTeam.slice(0, targetCount)) {
        const t = TICKETS.find((tk) => tk.id === ev.ticketId);
        if (t) shown.push(t);
      }
      if (shown.length < targetCount) {
        const nextTicket = pickNextRotationTicket(
          team.teamId,
          doneInTeam,
          TICKETS,
          teamIdx === 0 && shown.length === 0
        );
        if (nextTicket && !shown.some((s) => s.id === nextTicket.id)) {
          shown.push(nextTicket);
        }
      }
      map[team.teamId] = shown;
    });

    return map;
  }, [teamPlans, ticketEvidence, mode]);

  if (!profile) {
    return (
      <Card>
        <CardContent className="py-10 text-center space-y-4">
          <h1 className="text-xl font-bold text-zinc-950">Rotation Week</h1>
          <p className="text-sm text-zinc-600 max-w-md mx-auto">
            Complete onboarding or load an Example profile first so Meera can
            design your personalized team rotation.
          </p>
          <Link href="/join">
            <Button>Join DayOne Labs</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const handleComputeMatch = async () => {
    setMatchLoading(true);
    setMatchError(null);
    try {
      const res = await fetch("/api/career/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile,
          ticketEvidence,
          rotationEnjoyment,
          isEarlyEstimate: mode === "quick",
          exampleId: activeExampleId,
        }),
      });
      const json = (await res.json()) as Partial<MatchApiResponse> & {
        error?: string;
        demoMode?: boolean;
      };
      if (!res.ok || json.demoMode || !json.data) {
        setMatchError(
          json.error || "Could not generate your Career Snapshot. Please retry."
        );
        return;
      }
      setMatchAudit(json.meta ?? null);
      setRotationSummary({
        ...json.data,
        isEarlyEstimate: mode === "quick",
        completedAt: new Date().toISOString(),
      });
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch {
      setMatchError("Network error while matching roles. Please retry.");
    } finally {
      setMatchLoading(false);
    }
  };

  const primaryMatchedRole = rotationSummary?.recommendedRoleIds[0]
    ? ROLE_MAP[rotationSummary.recommendedRoleIds[0]]
    : undefined;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e3e0d8] pb-4">
        <div>
          <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-indigo-700 mb-1">
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Discover by Doing
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
            Rotation Week
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Try real tickets across your top-fit teams and rate what you enjoy
            before committing to a path.
          </p>
        </div>

        {/* Mode Switch */}
        <div className="flex rounded-xl border border-zinc-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setMode("quick")}
            className={cn(
              "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              mode === "quick"
                ? "bg-indigo-700 text-white"
                : "text-zinc-600 hover:text-zinc-950"
            )}
          >
            Quick Check (~10m)
          </button>
          <button
            type="button"
            onClick={() => setMode("full")}
            className={cn(
              "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              mode === "full"
                ? "bg-indigo-700 text-white"
                : "text-zinc-600 hover:text-zinc-950"
            )}
          >
            Full Rotation (3/team)
          </button>
        </div>
      </div>

      {/* Career Snapshot Result Card */}
      {rotationSummary && (
        <Card className="border-indigo-300 bg-indigo-50/40 shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <PersonaAvatar persona="riya" size="sm" />
                <div>
                  <CardTitle className="text-lg">Career Snapshot</CardTitle>
                  <p className="text-xs text-zinc-600">
                    40% ticket performance + 35% enjoyment + 25% profile fit
                  </p>
                </div>
              </div>
              {rotationSummary.isEarlyEstimate && (
                <Badge variant="amber">Early estimate (Quick Check)</Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-zinc-200 bg-white p-4 space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Recommended Career Paths
                </div>
                <div className="flex flex-wrap gap-2">
                  {rotationSummary.recommendedRoleIds.map((rid) => (
                    <Badge key={rid} variant="indigo" className="text-sm px-3 py-1">
                      {ROLE_MAP[rid]?.title ?? rid}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-zinc-200 bg-white p-4 space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Recommended Skills
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {rotationSummary.recommendedSkillIds.map((sid) => (
                    <Badge key={sid} variant="emerald">
                      {SKILL_MAP[sid]?.name ?? sid}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-zinc-200 bg-white p-4 space-y-1">
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Suggested Next Step
                </div>
                <p className="text-sm text-zinc-800">
                  {rotationSummary.suggestedNextStep}
                </p>
              </div>

              <div className="rounded-xl border border-zinc-200 bg-white p-4 space-y-1">
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Suggested Action
                </div>
                <p className="text-sm text-zinc-800">
                  {rotationSummary.suggestedAction}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-white p-4 text-sm text-zinc-700">
              <strong className="text-zinc-900">Riya&apos;s Note:</strong>{" "}
              {rotationSummary.whyYou}
            </div>

            <HowAiDecided audit={matchAudit} />

            {primaryMatchedRole && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="text-xs text-zinc-600">
                  Ready to lock in your target role and see your exact skill gaps?
                </span>
                <Button
                  onClick={() => {
                    updateProfile({ goalRoleId: primaryMatchedRole.id });
                    router.push("/review");
                  }}
                  className="gap-2"
                >
                  Join the {primaryMatchedRole.teamName}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Meera's Rotation Plan */}
      <Card>
        <CardContent className="flex items-start gap-3.5 pt-5">
          <PersonaAvatar persona="meera" />
          <div className="space-y-1">
            <div className="text-sm font-semibold text-zinc-950">
              Meera • Your Rotation Plan (
              {mode === "quick" ? "Quick Check" : "Full Rotation"})
            </div>
            <p className="text-sm text-zinc-600">
              I picked {teamPlans.length} teams matching your interests and
              skills:{" "}
              <strong>
                {teamPlans.map((t) => t.teamName).join(", ")}
              </strong>
              . Start with Day 1&apos;s ticket (fast live runner), then rate how
              much you enjoyed each team!
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Team Days */}
      <div className="space-y-4">
        {teamPlans.map((team, idx) => {
          const teamTickets = teamTicketsMap[team.teamId] ?? [];
          const enjoyment = rotationEnjoyment[team.teamId];

          return (
            <Card key={team.teamId}>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="indigo">Day {idx + 1}</Badge>
                    <CardTitle className="text-base">{team.teamName}</CardTitle>
                  </div>
                  <Badge variant="outline">Fit {team.fitScore}%</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-3 md:grid-cols-2">
                  {teamTickets.map((tk) => {
                    const ev = ticketEvidence[tk.id];
                    const passed = ev && ev.score >= 0.7;

                    return (
                      <div
                        key={tk.id}
                        className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 space-y-3"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <Badge variant="indigo">{tk.id}</Badge>
                              <Badge variant="outline">
                                {tk.type.toUpperCase()} • L{tk.level}
                              </Badge>
                            </div>
                            {ev && (
                              <Badge variant={passed ? "emerald" : "amber"}>
                                {passed ? (
                                  <span className="inline-flex items-center gap-1">
                                    <CheckCircle2 className="h-3 w-3" />
                                    {Math.round(ev.score * 100)}%
                                  </span>
                                ) : (
                                  `${Math.round(ev.score * 100)}%`
                                )}
                              </Badge>
                            )}
                          </div>
                          <div className="text-sm font-semibold text-zinc-900">
                            {tk.title}
                          </div>
                          <p className="text-xs text-zinc-600 line-clamp-2">
                            {tk.context}
                          </p>
                        </div>

                        <Button
                          size="sm"
                          variant={ev ? "outline" : "default"}
                          onClick={() => setOpenTicketId(tk.id)}
                          className="w-fit gap-1.5"
                        >
                          <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                          {ev ? "Reopen Ticket" : "Open Ticket"}
                        </Button>
                      </div>
                    );
                  })}
                </div>

                {/* Enjoyment Rating */}
                <div className="rounded-xl border border-zinc-200 bg-white p-3.5 space-y-2.5">
                  <div className="text-xs font-semibold text-zinc-800">
                    How much did you enjoy {team.teamName}?
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {EMOJI_RATINGS.map((em) => {
                      const active = enjoyment?.rating === em.value;
                      return (
                        <button
                          key={em.value}
                          type="button"
                          onClick={() =>
                            setRotationEnjoyment(
                              team.teamId,
                              em.value,
                              notes[team.teamId] ?? enjoyment?.note
                            )
                          }
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                            active
                              ? "border-indigo-700 bg-indigo-50 text-indigo-950 ring-1 ring-indigo-700"
                              : "border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100"
                          )}
                        >
                          <span aria-hidden="true">{em.emoji}</span>
                          <span>
                            {em.value}/5 {em.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <input
                    type="text"
                    value={notes[team.teamId] ?? enjoyment?.note ?? ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      setNotes((prev) => ({ ...prev, [team.teamId]: val }));
                      if (enjoyment?.rating) {
                        setRotationEnjoyment(team.teamId, enjoyment.rating, val);
                      }
                    }}
                    placeholder="What did you like or find tricky? (optional)"
                    aria-label={`What did you like about ${team.teamName}`}
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs text-zinc-800"
                  />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {matchError && (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
        >
          {matchError}
        </div>
      )}

      {/* Primary Action: Compute Career Match */}
      <div className="flex items-center justify-end">
        <Button
          size="lg"
          variant="amber"
          disabled={matchLoading}
          onClick={() => void handleComputeMatch()}
          className="gap-2"
        >
          {matchLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          )}
          Get Career Snapshot from Riya
        </Button>
      </div>
    </div>
  );
}

export default function RotationPage() {
  return (
    <Suspense
      fallback={
        <div className="h-48 animate-pulse rounded-2xl bg-zinc-100 p-6 text-sm text-zinc-500">
          Loading Rotation Week...
        </div>
      }
    >
      <RotationInner />
    </Suspense>
  );
}
