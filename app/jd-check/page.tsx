"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  FileSearch,
  Loader2,
} from "lucide-react";
import { ROLE_MAP, ROLES, SKILL_MAP } from "@/lib/data";
import { skillLevels } from "@/lib/engine";
import { useDayOneStore } from "@/lib/store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { HowAiDecided } from "@/components/ai/HowAiDecided";
import type { AuditPayload, Sprint } from "@/lib/types";

const SAMPLE_JD = `Junior Full Stack Developer (Fresher / 0-1 yr)
We are looking for a fresh graduate comfortable with HTML, CSS, JavaScript, and React on the frontend, plus Node.js, REST APIs, SQL databases, and Git for backend features. Familiarity with TypeScript and GraphQL is a plus.`;

interface JdResult {
  roleTitle: string;
  matchedRoleId: string | null;
  seniority: string;
  requiredSkillIds: string[];
  unmatchedTerms: string[];
  responsibilities: string[];
}

export default function JdCheckPage() {
  const router = useRouter();
  const profile = useDayOneStore((s) => s.profile);
  const activeExampleId = useDayOneStore((s) => s.activeExampleId);
  const ticketEvidence = useDayOneStore((s) => s.ticketEvidence);
  const proofChecks = useDayOneStore((s) => s.proofChecks);
  const sprints = useDayOneStore((s) => s.sprints);
  const currentSprintNumber = useDayOneStore((s) => s.currentSprintNumber);

  const updateProfile = useDayOneStore((s) => s.updateProfile);
  const setSprints = useDayOneStore((s) => s.setSprints);

  const [jdText, setJdText] = useState(SAMPLE_JD);
  const [loading, setLoading] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<JdResult | null>(null);
  const [audit, setAudit] = useState<AuditPayload | null>(null);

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

  const handleAnalyze = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/jd/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jdText,
          profile: profile ? { id: profile.id, name: profile.name } : null,
          exampleId: activeExampleId,
        }),
      });
      const json = (await res.json()) as {
        data?: JdResult;
        meta?: AuditPayload;
        error?: string;
        demoMode?: boolean;
      };
      if (!res.ok || json.demoMode || !json.data) {
        setError(json.error || "Unable to analyze job description.");
        return;
      }
      setResult(json.data);
      setAudit(json.meta ?? null);
    } catch {
      setError("Network error analyzing JD.");
    } finally {
      setLoading(false);
    }
  };

  const handlePrepareForJd = async () => {
    if (!profile || !result) return;
    setPreparing(true);
    const targetRoleId = result.matchedRoleId ?? ROLES[0]!.id;
    updateProfile({ goalRoleId: targetRoleId });
    try {
      const res = await fetch("/api/sprint/replan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile,
          roleId: targetRoleId,
          reason: "Preparing for this JD",
          newHoursPerWeek: profile.hoursPerWeek,
          currentSprintNumber,
          currentSprints: sprints,
          ticketEvidence,
          proofChecks,
          exampleId: activeExampleId,
        }),
      });
      const json = (await res.json()) as {
        data?: { sprints: Sprint[] };
        demoMode?: boolean;
      };
      if (res.ok && !json.demoMode && json.data?.sprints) {
        setSprints(json.data.sprints, true);
      }
      router.push("/board");
    } finally {
      setPreparing(false);
    }
  };

  const matched =
    result?.requiredSkillIds.filter(
      (sid) => (levels[sid]?.verifiedLevel ?? 0) >= 2
    ) ?? [];
  const partial =
    result?.requiredSkillIds.filter(
      (sid) =>
        (levels[sid]?.verifiedLevel ?? 0) === 1 ||
        ((levels[sid]?.verifiedLevel ?? 0) === 0 &&
          (levels[sid]?.selfLevel ?? 0) >= 1)
    ) ?? [];
  const missing =
    result?.requiredSkillIds.filter(
      (sid) => !matched.includes(sid) && !partial.includes(sid)
    ) ?? [];

  return (
    <div className="space-y-6">
      <div className="border-b border-[#e3e0d8] pb-4">
        <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-indigo-700 mb-1">
          <FileSearch className="h-3.5 w-3.5" aria-hidden="true" />
          JD Match &amp; Gap Planner
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
          Job Description Check
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Paste any job description to compare its requirements against your
          verified DayOne Labs skill levels.
        </p>
      </div>

      <Card>
        <CardContent className="pt-5 space-y-4">
          <textarea
            rows={6}
            value={jdText}
            onChange={(e) => setJdText(e.target.value)}
            aria-label="Paste job description"
            placeholder="Paste a real job description here..."
            className="w-full rounded-xl border border-zinc-300 bg-white p-3.5 text-sm text-zinc-900"
          />

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
            >
              {error}
            </div>
          )}

          <div className="flex justify-end">
            <Button
              disabled={loading || jdText.trim().length < 20}
              onClick={() => void handleAnalyze()}
              className="gap-1.5"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileSearch className="h-4 w-4" />
              )}
              Analyze JD Match
            </Button>
          </div>
        </CardContent>
      </Card>

      {result && (
        <Card className="border-indigo-200">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-lg">{result.roleTitle}</CardTitle>
                <p className="text-xs text-zinc-600">
                  Seniority: {result.seniority}
                  {result.matchedRoleId
                    ? ` • Closest DayOne Role: ${ROLE_MAP[result.matchedRoleId]?.title}`
                    : ""}
                </p>
              </div>
              {profile ? (
                <Button
                  variant="amber"
                  disabled={preparing}
                  onClick={() => void handlePrepareForJd()}
                  className="gap-1.5"
                >
                  {preparing && <Loader2 className="h-4 w-4 animate-spin" />}
                  Prepare me for this role
                  <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Link href="/join">
                  <Button size="sm">Join to Plan Sprints</Button>
                </Link>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 md:grid-cols-3">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 space-y-2">
                <div className="text-xs font-semibold text-emerald-900">
                  Matched ({matched.length})
                </div>
                <div className="flex flex-wrap gap-1">
                  {matched.map((sid) => (
                    <Badge key={sid} variant="emerald" className="gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      {SKILL_MAP[sid]?.name ?? sid}
                    </Badge>
                  ))}
                  {matched.length === 0 && (
                    <span className="text-xs text-zinc-500">None verified at L2+ yet</span>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 space-y-2">
                <div className="text-xs font-semibold text-amber-900">
                  Partial / Unverified ({partial.length})
                </div>
                <div className="flex flex-wrap gap-1">
                  {partial.map((sid) => (
                    <Badge key={sid} variant="amber">
                      {SKILL_MAP[sid]?.name ?? sid}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-red-200 bg-red-50/60 p-3 space-y-2">
                <div className="text-xs font-semibold text-red-900">
                  Missing ({missing.length})
                </div>
                <div className="flex flex-wrap gap-1">
                  {missing.map((sid) => (
                    <Badge key={sid} variant="red">
                      {SKILL_MAP[sid]?.name ?? sid}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>

            {result.unmatchedTerms.length > 0 && (
              <div className="text-xs text-zinc-600">
                <strong>Additional JD terms outside core catalog:</strong>{" "}
                {result.unmatchedTerms.join(", ")}
              </div>
            )}

            <HowAiDecided audit={audit} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
