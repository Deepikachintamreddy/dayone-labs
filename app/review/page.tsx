"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  RefreshCw,
  TrendingUp,
} from "lucide-react";
import { ROLE_MAP, ROLES, SKILL_MAP } from "@/lib/data";
import { gaps, hireReadiness, skillLevels } from "@/lib/engine";
import { useDayOneStore } from "@/lib/store";
import { hashInput, readClientAiCache, writeClientAiCache } from "@/lib/ai/cache";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PersonaAvatar } from "@/components/ai/PersonaAvatar";
import { HowAiDecided } from "@/components/ai/HowAiDecided";
import { SkillRadarChart } from "@/components/review/SkillRadarChart";
import type { AuditPayload } from "@/lib/types";

interface ReviewWriteResponse {
  data: {
    summary: string;
    existingSkillsLabel: string;
    skillsToDevelop: string[];
    identifiedGap: string;
    recommendedNextStep: string;
    encouragement: string;
  };
  meta: AuditPayload;
}

export default function ReviewPage() {
  const router = useRouter();
  const profile = useDayOneStore((s) => s.profile);
  const activeExampleId = useDayOneStore((s) => s.activeExampleId);
  const ticketEvidence = useDayOneStore((s) => s.ticketEvidence);
  const proofChecks = useDayOneStore((s) => s.proofChecks);
  const rotationSummary = useDayOneStore((s) => s.rotationSummary);
  const updateProfile = useDayOneStore((s) => s.updateProfile);
  const setLastReviewSummary = useDayOneStore((s) => s.setLastReviewSummary);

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

  const [reviewData, setReviewData] = useState<ReviewWriteResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchReview = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    setError(null);

    const cacheKey = hashInput({
      task: "reviewWrite",
      roleId: role.id,
      readiness,
      self: profile.selfRatings,
      evCount: Object.keys(ticketEvidence).length,
      pcCount: proofChecks.length,
    });

    const cached = readClientAiCache<ReviewWriteResponse>(cacheKey);
    if (cached) {
      setReviewData(cached);
      setLastReviewSummary({
        ...cached.data,
        createdAt: new Date().toISOString(),
      });
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/review/write", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile,
          roleId: role.id,
          ticketEvidence,
          proofChecks,
          exampleId: activeExampleId,
        }),
      });
      const json = (await res.json()) as Partial<ReviewWriteResponse> & {
        error?: string;
        demoMode?: boolean;
      };
      if (!res.ok || json.demoMode || !json.data) {
        setError(
          json.error || "Unable to load Meera's performance review. Please retry."
        );
        return;
      }
      const valid = json as ReviewWriteResponse;
      writeClientAiCache(cacheKey, valid);
      setReviewData(valid);
      setLastReviewSummary({
        ...valid.data,
        createdAt: new Date().toISOString(),
      });
    } catch {
      setError("Network error loading performance review. Please retry.");
    } finally {
      setLoading(false);
    }
  }, [
    profile,
    role.id,
    readiness,
    ticketEvidence,
    proofChecks,
    activeExampleId,
    setLastReviewSummary,
  ]);

  useEffect(() => {
    void fetchReview();
  }, [fetchReview]);

  if (!profile) {
    return (
      <Card>
        <CardContent className="py-10 text-center space-y-4">
          <h1 className="text-xl font-bold text-zinc-950">Performance Review</h1>
          <p className="text-sm text-zinc-600 max-w-md mx-auto">
            Join DayOne Labs or load an Example profile first to inspect your
            verified skills vs target role gaps.
          </p>
          <Link href="/join">
            <Button>Join DayOne Labs</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const strengths = roleGaps.filter((g) => g.classification === "strength");
  const growthAreas = roleGaps.filter((g) => g.classification === "developing");
  const notStarted = roleGaps.filter((g) => g.classification === "missing");
  const totalHours = roleGaps.reduce((sum, g) => sum + g.estimatedHours, 0);

  const buildUpCallouts = roleGaps.filter((g) => g.selfRated - g.verified >= 2);
  const hiddenStrengths = roleGaps.filter((g) => g.verified > g.selfRated);

  return (
    <div className="space-y-6 min-w-0 overflow-x-hidden">
      {/* Header + Target Role Selector */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e3e0d8] pb-4">
        <div>
          <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-indigo-700 mb-1">
            Meera&apos;s Performance Review
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
            Skill Gap Analysis &amp; Hire Readiness
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Comparing verified ticket/proof evidence against self-ratings for{" "}
            <strong>{role.title}</strong>.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="review-role-select" className="text-xs font-medium text-zinc-600">
            Target Role:
          </label>
          <select
            id="review-role-select"
            value={role.id}
            onChange={(e) => updateProfile({ goalRoleId: e.target.value })}
            className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-900"
          >
            {ROLES.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Hire Readiness Banner */}
      <Card className="border-indigo-200 bg-white">
        <CardContent className="flex flex-wrap items-center justify-between gap-6 pt-6">
          <div className="space-y-1 max-w-xl">
            <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Verified Hire Readiness ({role.title})
            </div>
            <div className="flex items-baseline gap-3">
              <span className="text-4xl font-bold tracking-tight text-indigo-700">
                {readiness}%
              </span>
              <span className="text-sm text-zinc-600">
                {totalHours} estimated hours to reach target levels
              </span>
            </div>
            <p className="text-xs text-zinc-600">
              Only verified evidence (passed tickets scored 0.7+ and passed
              proof checks) increases Hire Readiness—self-ratings alone never
              inflate this number.
            </p>
          </div>

          <Button
            variant="amber"
            onClick={() => router.push("/board")}
            className="gap-2"
          >
            Build my Sprint Plan
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </CardContent>
      </Card>

      {/* Gap Snapshot Card */}
      {error && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="flex items-center justify-between gap-4 py-4">
            <span className="text-sm text-amber-950">{error}</span>
            <Button variant="outline" size="sm" onClick={() => void fetchReview()}>
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </Button>
          </CardContent>
        </Card>
      )}

      {loading && !reviewData && (
        <Card>
          <CardContent className="py-8">
            <div className="h-28 animate-pulse rounded-xl bg-zinc-100 p-4 text-sm text-zinc-500">
              Meera is reviewing your verified skills and target gaps...
            </div>
          </CardContent>
        </Card>
      )}

      {reviewData && (
        <Card className="border-indigo-300 bg-indigo-50/40 shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2.5">
              <PersonaAvatar persona="meera" size="sm" />
              <div>
                <CardTitle className="text-lg">Gap Snapshot</CardTitle>
                <p className="text-xs text-zinc-600">{reviewData.data.summary}</p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-zinc-200 bg-white p-4 space-y-1.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Existing Skills
                </div>
                <div className="text-sm font-semibold text-emerald-800">
                  {reviewData.data.existingSkillsLabel}
                </div>
              </div>

              <div className="rounded-xl border border-zinc-200 bg-white p-4 space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Skills to Develop
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {reviewData.data.skillsToDevelop.map((sid) => (
                    <Badge key={sid} variant="indigo">
                      {SKILL_MAP[sid]?.name ?? sid}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-zinc-200 bg-white p-4 space-y-1">
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Identified Gap
                </div>
                <p className="text-sm text-zinc-800">
                  {reviewData.data.identifiedGap}
                </p>
              </div>

              <div className="rounded-xl border border-zinc-200 bg-white p-4 space-y-1">
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Recommended Next Step
                </div>
                <p className="text-sm text-zinc-800">
                  {reviewData.data.recommendedNextStep}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs font-medium text-emerald-950">
              <strong>Meera:</strong> {reviewData.data.encouragement}
            </div>

            <HowAiDecided audit={reviewData.meta} />
          </CardContent>
        </Card>
      )}

      {/* Radar Chart + Self vs Evidence Callouts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7 min-w-0 overflow-hidden">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              Verified vs Self-Rated vs Target Levels
            </CardTitle>
          </CardHeader>
          <CardContent>
            <SkillRadarChart roleGaps={roleGaps} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Self View vs Evidence</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {hiddenStrengths.map((g) => (
              <div
                key={`hs_${g.skillId}`}
                className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950 space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{g.skillName}</span>
                  <Badge variant="emerald" className="gap-1">
                    <TrendingUp className="h-3 w-3" />
                    Hidden strength
                  </Badge>
                </div>
                <p>
                  You rated yourself {g.selfRated}/5, but your verified tickets
                  already prove level {g.verified}/5!
                </p>
              </div>
            ))}

            {buildUpCallouts.map((g) => (
              <div
                key={`bu_${g.skillId}`}
                className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-950 space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{g.skillName}</span>
                  <Badge variant="amber">Let&apos;s build this up</Badge>
                </div>
                <p>
                  Self-rated {g.selfRated}/5 with {g.verified}/5 verified proof
                  so far. Passing 1-2 quick tickets will verify this skill!
                </p>
              </div>
            ))}

            {hiddenStrengths.length === 0 && buildUpCallouts.length === 0 && (
              <p className="text-xs text-zinc-600">
                Your self-ratings closely match your verified evidence so far.
                Keep solving sprint tickets to unlock verified levels.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 3 Skill Groups with Estimated Hours */}
      <div className="grid gap-4 md:grid-cols-3">
        {[
          {
            title: "Strengths",
            items: strengths,
            badge: "emerald" as const,
            empty: "Complete target-level tickets to turn skills into verified strengths.",
          },
          {
            title: "Growth Areas",
            items: growthAreas,
            badge: "amber" as const,
            empty: "No partial-gap skills right now.",
          },
          {
            title: "Not Started",
            items: notStarted,
            badge: "outline" as const,
            empty: "You have started every required skill for this role!",
          },
        ].map((group) => {
          const groupHours = group.items.reduce(
            (sum, g) => sum + g.estimatedHours,
            0
          );
          return (
            <Card key={group.title}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{group.title}</CardTitle>
                  <Badge variant={group.badge} className="gap-1">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {groupHours}h
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {group.items.length === 0 ? (
                  <p className="text-xs text-zinc-500">{group.empty}</p>
                ) : (
                  group.items.map((g) => (
                    <div
                      key={g.skillId}
                      className="flex items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-zinc-900 flex items-center gap-1.5">
                          {g.verified >= g.target && (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          )}
                          {g.skillName}
                        </div>
                        <div className="text-[11px] text-zinc-500">
                          Current {g.current}/{g.target}
                          {g.unverified && g.selfRated > 0 ? " (unverified)" : ""}
                        </div>
                      </div>
                      <span className="font-medium text-zinc-700">
                        {g.estimatedHours}h
                      </span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Primary Action */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-5">
        <div className="flex items-center gap-2.5 text-sm text-indigo-950">
          <TrendingUp className="h-5 w-5 text-indigo-700" aria-hidden="true" />
          <span>
            Total estimated learning effort: <strong>{totalHours} hours</strong>
            . Turn these gaps into weekly sprints next.
          </span>
        </div>
        <Button onClick={() => router.push("/board")} className="gap-2">
          Build my Sprint Plan
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
