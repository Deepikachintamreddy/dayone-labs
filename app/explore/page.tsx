"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Compass,
  HelpCircle,
  RefreshCw,
  Search,
} from "lucide-react";
import { ROLES, SKILL_MAP } from "@/lib/data";
import { teamFit } from "@/lib/engine";
import { useDayOneStore } from "@/lib/store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { InterestTag } from "@/lib/types";

const INTEREST_FILTERS: Array<{ id: "all" | InterestTag; label: string }> = [
  { id: "all", label: "All Interests" },
  { id: "ai", label: "AI" },
  { id: "data", label: "Data" },
  { id: "building_products", label: "Building Products" },
  { id: "problem_solving", label: "Problem Solving" },
  { id: "design", label: "Design" },
  { id: "infrastructure", label: "Infrastructure" },
  { id: "security", label: "Security" },
  { id: "mobile", label: "Mobile" },
  { id: "people", label: "Product & People" },
];

function FitRing({ score }: { score: number }) {
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, score)) / 100) * circumference;

  return (
    <div className="relative inline-flex h-14 w-14 shrink-0 items-center justify-center">
      <svg className="h-14 w-14 -rotate-90" viewBox="0 0 48 48" aria-hidden="true">
        <circle
          cx="24"
          cy="24"
          r={radius}
          fill="none"
          stroke="#e4e4e7"
          strokeWidth="4"
        />
        <circle
          cx="24"
          cy="24"
          r={radius}
          fill="none"
          stroke={score >= 70 ? "#059669" : score >= 50 ? "#4338ca" : "#d97706"}
          strokeWidth="4"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute text-xs font-bold text-zinc-900">{score}%</span>
    </div>
  );
}

export default function ExplorePage() {
  const router = useRouter();
  const profile = useDayOneStore((s) => s.profile);
  const updateProfile = useDayOneStore((s) => s.updateProfile);

  const [query, setQuery] = useState("");
  const [teamFilter, setTeamFilter] = useState<string>("all");
  const [interestFilter, setInterestFilter] = useState<"all" | InterestTag>("all");
  const [openWhyRoleId, setOpenWhyRoleId] = useState<string | null>(null);

  const teams = useMemo(() => {
    const seen = new Map<string, string>();
    for (const r of ROLES) {
      seen.set(r.teamId, r.teamName);
    }
    return Array.from(seen.entries()).map(([id, name]) => ({ id, name }));
  }, []);

  const rankedRoles = useMemo(() => {
    return ROLES.map((role) => {
      const fit = profile
        ? teamFit(profile, role)
        : {
            roleId: role.id,
            score: 50,
            interestScore: 25,
            skillScore: 15,
            educationScore: 10,
            reasons: ["Complete onboarding to see your personalized fit score."],
          };
      return { role, fit };
    }).sort((a, b) => b.fit.score - a.fit.score);
  }, [profile]);

  const filtered = rankedRoles.filter(({ role }) => {
    if (teamFilter !== "all" && role.teamId !== teamFilter) return false;
    if (interestFilter !== "all" && !role.interestTags.includes(interestFilter)) {
      return false;
    }
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      return (
        role.title.toLowerCase().includes(q) ||
        role.summary.toLowerCase().includes(q) ||
        role.teamName.toLowerCase().includes(q) ||
        role.skills.some((s) =>
          (SKILL_MAP[s.skillId]?.name ?? s.skillId).toLowerCase().includes(q)
        )
      );
    }
    return true;
  });

  const handleChoosePath = (roleId: string) => {
    if (!profile) {
      router.push("/join");
      return;
    }
    updateProfile({ goalRoleId: roleId });
    router.push("/review");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e3e0d8] pb-4">
        <div>
          <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-indigo-700 mb-1">
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            DayOne Labs Engineering Teams
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
            Career Explorer
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Compare roles by day-in-the-life work, core skills, and Indian
            entry titles, sorted by your deterministic team fit.
          </p>
        </div>

        <Button
          variant="amber"
          onClick={() => router.push("/rotation")}
          className="gap-2"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Start Rotation Week
        </Button>
      </div>

      {/* Filters */}
      <div className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-4">
        <div className="grid gap-3 md:grid-cols-2">
          <div className="relative">
            <Search
              className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search role or skill (e.g., Python, React, Security)..."
              aria-label="Search roles"
              className="w-full rounded-xl border border-zinc-300 bg-white pl-9 pr-3 py-2 text-sm text-zinc-900"
            />
          </div>

          <select
            aria-label="Filter by team"
            value={teamFilter}
            onChange={(e) => setTeamFilter(e.target.value)}
            className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
          >
            <option value="all">All 9 Teams</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {INTEREST_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setInterestFilter(f.id)}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                interestFilter === f.id
                  ? "bg-indigo-700 text-white"
                  : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Role Cards */}
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center space-y-3">
            <p className="text-sm text-zinc-600">
              No roles match your current search or filters.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setQuery("");
                setTeamFilter("all");
                setInterestFilter("all");
              }}
            >
              Reset Filters
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {filtered.map(({ role, fit }) => {
            const isGoal = profile?.goalRoleId === role.id;
            const whyOpen = openWhyRoleId === role.id;

            return (
              <Card
                key={role.id}
                className={cn(
                  "flex flex-col justify-between",
                  isGoal && "border-indigo-400 ring-1 ring-indigo-200"
                )}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline">{role.teamName}</Badge>
                        {isGoal && (
                          <Badge variant="emerald" className="gap-1">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            Current Goal
                          </Badge>
                        )}
                      </div>
                      <CardTitle className="text-lg">{role.title}</CardTitle>
                    </div>

                    <div className="flex flex-col items-center gap-1">
                      <FitRing score={fit.score} />
                      <button
                        type="button"
                        onClick={() =>
                          setOpenWhyRoleId(whyOpen ? null : role.id)
                        }
                        aria-expanded={whyOpen}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-700 hover:underline cursor-pointer"
                      >
                        <HelpCircle className="h-3 w-3" aria-hidden="true" />
                        Why you
                      </button>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  {whyOpen && (
                    <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 text-xs text-indigo-950 space-y-1">
                      <div className="font-semibold">
                        Deterministic Fit Breakdown ({fit.score}/100):
                      </div>
                      <div className="text-[11px] text-indigo-800">
                        Interests {fit.interestScore}/50 • Skills{" "}
                        {fit.skillScore}/35 • Background {fit.educationScore}/15
                      </div>
                      <ul className="list-disc pl-4 space-y-0.5 pt-1">
                        {fit.reasons.map((reason, idx) => (
                          <li key={idx}>{reason}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <p className="text-sm text-zinc-600">{role.summary}</p>

                  <div className="space-y-1">
                    <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                      Day in the life
                    </div>
                    <ul className="list-disc pl-4 text-xs text-zinc-700 space-y-1">
                      {role.dayInLife.map((bullet, idx) => (
                        <li key={idx}>{bullet}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                      Key Skills
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {role.skills.slice(0, 6).map((rs) => (
                        <Badge key={rs.skillId} variant="default">
                          {SKILL_MAP[rs.skillId]?.name ?? rs.skillId}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div className="text-xs text-zinc-600">
                    <span className="font-semibold text-zinc-800">
                      Entry titles in India:
                    </span>{" "}
                    {role.entryTitlesIndia.join(", ")}
                  </div>

                  <div className="flex flex-wrap gap-2.5 pt-2 border-t border-zinc-100">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => router.push(`/rotation?team=${role.teamId}`)}
                    >
                      Try in Rotation
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handleChoosePath(role.id)}
                      className="ml-auto"
                    >
                      {isGoal ? "Review Gaps" : "Choose this path"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
