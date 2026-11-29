"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Code2,
  Download,
  ExternalLink,
  FolderKanban,
  Loader2,
  Play,
  Search,
} from "lucide-react";
import { ROLE_MAP, ROLES, SKILL_MAP, TICKETS, getTeamName } from "@/lib/data";
import { downloadSprintIcs } from "@/lib/export/icsExport";
import { gaps, groupPhases, skillLevels } from "@/lib/engine";
import { useDayOneStore } from "@/lib/store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PersonaAvatar } from "@/components/ai/PersonaAvatar";
import { HowAiDecided } from "@/components/ai/HowAiDecided";
import { ProofCheckModal } from "@/components/board/ProofCheckModal";
import { cn } from "@/lib/utils";
import type {
  AuditPayload,
  PhaseGroup,
  Sprint,
  SprintItem,
  SprintPlanResult,
  TicketType,
} from "@/lib/types";

const TYPE_FILTERS: Array<{ id: "all" | TicketType; label: string }> = [
  { id: "all", label: "All (49)" },
  { id: "python", label: "Python" },
  { id: "sql", label: "SQL" },
  { id: "javascript", label: "JavaScript" },
  { id: "html", label: "HTML/CSS" },
  { id: "written", label: "Written" },
  { id: "design", label: "Design" },
];

const KANBAN_COLUMNS: Array<{
  id: SprintItem["status"];
  label: string;
}> = [
  { id: "todo", label: "To Do" },
  { id: "in_progress", label: "In Progress" },
  { id: "in_review", label: "In Review" },
  { id: "done", label: "Done" },
];

export default function BoardPage() {
  const profile = useDayOneStore((s) => s.profile);
  const activeExampleId = useDayOneStore((s) => s.activeExampleId);
  const ticketEvidence = useDayOneStore((s) => s.ticketEvidence);
  const proofChecks = useDayOneStore((s) => s.proofChecks);
  const sprints = useDayOneStore((s) => s.sprints);
  const planVersion = useDayOneStore((s) => s.planVersion);
  const currentSprintNumber = useDayOneStore((s) => s.currentSprintNumber);
  const rotationSummary = useDayOneStore((s) => s.rotationSummary);

  const setOpenTicketId = useDayOneStore((s) => s.setOpenTicketId);
  const setSprints = useDayOneStore((s) => s.setSprints);
  const updateProfile = useDayOneStore((s) => s.updateProfile);
  const updateSprintItemStatus = useDayOneStore(
    (s) => s.updateSprintItemStatus
  );
  const completeSprintDemoDay = useDayOneStore(
    (s) => s.completeSprintDemoDay
  );

  const [tab, setTab] = useState<"sprint" | "tickets">("sprint");
  const [selectedSprintNum, setSelectedSprintNum] = useState<number>(
    currentSprintNumber || 1
  );
  const [planning, setPlanning] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [planAudit, setPlanAudit] = useState<AuditPayload | null>(null);
  const [feasibilityInfo, setFeasibilityInfo] =
    useState<SprintPlanResult | null>(null);

  const [proofModal, setProofModal] = useState<{
    skillId: string;
    currentLevel: number;
    sprintNumber: number;
    itemId: string;
  } | null>(null);

  // Practice tickets filters
  const [typeFilter, setTypeFilter] = useState<"all" | TicketType>("all");
  const [query, setQuery] = useState("");

  const resolvedRoleId = useMemo(() => {
    if (
      profile &&
      profile.goalRoleId !== "not_sure" &&
      ROLE_MAP[profile.goalRoleId]
    ) {
      return profile.goalRoleId;
    }
    if (
      rotationSummary?.recommendedRoleIds[0] &&
      ROLE_MAP[rotationSummary.recommendedRoleIds[0]]
    ) {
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

  const roleGaps = useMemo(() => gaps(levels, role, SKILL_MAP), [levels, role]);

  const phases: PhaseGroup[] = useMemo(
    () => groupPhases(sprints, SKILL_MAP),
    [sprints]
  );

  const activeSprint =
    sprints.find((s) => s.sprint === selectedSprintNum) ?? sprints[0];

  const handleBuildSprintPlan = async (
    overrideHours?: number,
    overrideWeeks?: number
  ) => {
    if (!profile) return;
    setPlanning(true);
    setPlanError(null);

    if (overrideHours !== undefined || overrideWeeks !== undefined) {
      updateProfile({
        ...(overrideHours !== undefined ? { hoursPerWeek: overrideHours } : {}),
        ...(overrideWeeks !== undefined ? { targetWeeks: overrideWeeks } : {}),
      });
    }

    try {
      const res = await fetch("/api/sprint/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile: {
            ...profile,
            hoursPerWeek: overrideHours ?? profile.hoursPerWeek,
            targetWeeks: overrideWeeks ?? profile.targetWeeks,
          },
          roleId: role.id,
          ticketEvidence,
          proofChecks,
          overrideHoursPerWeek: overrideHours,
          overrideTargetWeeks: overrideWeeks,
          exampleId: activeExampleId,
        }),
      });
      const json = (await res.json()) as {
        data?: {
          sprints: Sprint[];
          phases: PhaseGroup[];
          planResult: SprintPlanResult;
        };
        meta?: AuditPayload;
        error?: string;
        demoMode?: boolean;
      };
      if (!res.ok || json.demoMode || !json.data) {
        setPlanError(
          json.error || "Could not build sprint plan right now. Please retry."
        );
        return;
      }
      setSprints(json.data.sprints, true);
      setFeasibilityInfo(json.data.planResult);
      setPlanAudit(json.meta ?? null);
      setSelectedSprintNum(1);
      setTab("sprint");
    } catch {
      setPlanError("Network error building sprint plan. Please retry.");
    } finally {
      setPlanning(false);
    }
  };

  const filteredTickets = TICKETS.filter((t) => {
    if (typeFilter !== "all" && t.type !== typeFilter) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      return (
        t.id.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.skillIds.some((s) => s.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const renderResourceLinks = (skillId?: string) => {
    if (!skillId) return null;
    const sk = SKILL_MAP[skillId];
    if (!sk || sk.resources.length === 0) return null;
    return (
      <div className="flex flex-wrap gap-1.5 pt-1">
        {sk.resources.map((r) => (
          <a
            key={r.id}
            href={r.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2 py-0.5 text-[11px] font-medium text-indigo-700 hover:bg-indigo-50"
          >
            {r.title}
            <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
          </a>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e3e0d8] pb-4">
        <div>
          <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-indigo-700 mb-1">
            <FolderKanban className="h-3.5 w-3.5" aria-hidden="true" />
            Sprint Plan &amp; Board {planVersion > 0 ? `· v${planVersion}` : ""}
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
            Sprint Plan &amp; Practice Board
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            {profile
              ? `Tailored for ${role.title} (${profile.hoursPerWeek}h/week across ${profile.targetWeeks} weeks).`
              : "Explore and solve live-tested engineering tickets across 9 teams."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-zinc-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setTab("sprint")}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer",
                tab === "sprint"
                  ? "bg-indigo-700 text-white"
                  : "text-zinc-600 hover:text-zinc-950"
              )}
            >
              Sprint Roadmap
            </button>
            <button
              type="button"
              onClick={() => setTab("tickets")}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer",
                tab === "tickets"
                  ? "bg-indigo-700 text-white"
                  : "text-zinc-600 hover:text-zinc-950"
              )}
            >
              All 49 Practice Tickets
            </button>
          </div>

          {profile && sprints.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => downloadSprintIcs(sprints, role.title)}
              className="gap-1.5"
            >
              <Download className="h-3.5 w-3.5" />
              Export .ics
            </Button>
          )}

          {profile && (
            <Button
              disabled={planning}
              onClick={() => void handleBuildSprintPlan()}
              className="gap-1.5"
            >
              {planning ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Calendar className="h-4 w-4" aria-hidden="true" />
              )}
              {sprints.length > 0 ? "Rebuild Sprint Plan" : "Build my Sprint Plan"}
            </Button>
          )}
        </div>
      </div>

      {planError && (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
        >
          {planError}
        </div>
      )}

      {/* Honest Feasibility Warning */}
      {feasibilityInfo && !feasibilityInfo.feasible && profile && (
        <Card className="border-amber-300 bg-amber-50/70">
          <CardContent className="pt-5 space-y-3">
            <div className="flex items-start gap-3">
              <PersonaAvatar persona="meera" size="sm" />
              <div className="space-y-1">
                <div className="text-sm font-semibold text-zinc-950">
                  Meera • Schedule Reality Check
                </div>
                <p className="text-sm text-zinc-800">
                  This goal needs about{" "}
                  <strong>{feasibilityInfo.totalRequiredHours} hours</strong> of
                  learning. At {profile.hoursPerWeek}h/week over{" "}
                  {profile.targetWeeks} weeks, you have{" "}
                  <strong>{feasibilityInfo.availableHours} learning hours</strong>.
                  I deferred:{" "}
                  <span className="font-medium">
                    {feasibilityInfo.deferredSkills
                      .map((id) => SKILL_MAP[id]?.name ?? id)
                      .join(", ") || "lower-priority topics"}
                  </span>
                  .
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2.5 pl-10">
              <Button
                size="sm"
                variant="outline"
                disabled={planning}
                onClick={() =>
                  void handleBuildSprintPlan(
                    profile.hoursPerWeek,
                    feasibilityInfo.suggestedWeeks
                  )
                }
              >
                Extend to {feasibilityInfo.suggestedWeeks} weeks
              </Button>
              <Button
                size="sm"
                variant="amber"
                disabled={planning}
                onClick={() =>
                  void handleBuildSprintPlan(
                    feasibilityInfo.suggestedHoursPerWeek,
                    profile.targetWeeks
                  )
                }
              >
                Increase to {feasibilityInfo.suggestedHoursPerWeek} hours/week
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* SPRINT PLAN TAB */}
      {tab === "sprint" && (
        <div className="space-y-6">
          {!profile ? (
            <Card>
              <CardContent className="py-8 text-center space-y-3">
                <p className="text-sm text-zinc-600">
                  Join DayOne Labs or pick an Example profile to generate a
                  prerequisite-ordered Sprint Plan.
                </p>
                <Link href="/join">
                  <Button>Join DayOne Labs</Button>
                </Link>
              </CardContent>
            </Card>
          ) : sprints.length === 0 ? (
            <Card className="border-indigo-200 bg-indigo-50/40">
              <CardContent className="flex flex-wrap items-center justify-between gap-4 py-6">
                <div className="space-y-1">
                  <div className="text-base font-semibold text-zinc-950">
                    Ready to build your {profile.targetWeeks}-week Sprint Plan for{" "}
                    {role.title}
                  </div>
                  <p className="text-sm text-zinc-600">
                    Total gap effort: {roleGaps.reduce((s, g) => s + g.estimatedHours, 0)}h
                    packed at 80% tickets/learning and 20% project work (never
                    over {profile.hoursPerWeek}h/week).
                  </p>
                </div>
                <Button
                  size="lg"
                  disabled={planning}
                  onClick={() => void handleBuildSprintPlan()}
                  className="gap-2"
                >
                  {planning ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Play className="h-4 w-4" aria-hidden="true" />
                  )}
                  Generate Sprint Plan
                </Button>
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Plan at a glance table */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Plan at a glance</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm border-collapse">
                      <thead>
                        <tr className="border-b border-zinc-200 text-xs uppercase text-zinc-500">
                          <th className="py-2 pr-4">Timeline</th>
                          <th className="py-2 pr-4">Learning Focus</th>
                          <th className="py-2">Suggested Activity</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100">
                        {phases.map((ph) => (
                          <tr key={ph.phase}>
                            <td className="py-3 pr-4 font-semibold text-indigo-800 whitespace-nowrap">
                              {ph.timeline}
                            </td>
                            <td className="py-3 pr-4 font-medium text-zinc-900">
                              {ph.learningFocus}
                            </td>
                            <td className="py-3 text-zinc-600">
                              {ph.suggestedActivity}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <HowAiDecided audit={planAudit} />
                </CardContent>
              </Card>

              {/* Sprint Selector */}
              <div className="flex flex-wrap items-center gap-2">
                {sprints.map((sp) => {
                  const isCurrent = sp.sprint === activeSprint?.sprint;
                  const doneCount = sp.items.filter(
                    (it) => it.status === "done"
                  ).length;
                  return (
                    <button
                      key={sp.sprint}
                      type="button"
                      onClick={() => setSelectedSprintNum(sp.sprint)}
                      className={cn(
                        "rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                        isCurrent
                          ? "border-indigo-700 bg-indigo-700 text-white"
                          : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                      )}
                    >
                      Sprint {sp.sprint}{" "}
                      <span className="opacity-80">
                        ({doneCount}/{sp.items.length})
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Active Sprint Header & Kanban */}
              {activeSprint && (
                <div className="space-y-4">
                  <Card className="border-zinc-200">
                    <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-5">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="indigo">
                            Sprint {activeSprint.sprint}
                          </Badge>
                          <Badge variant="outline" className="gap-1">
                            <Calendar className="h-3 w-3" aria-hidden="true" />
                            {activeSprint.startDate} to {activeSprint.endDate}
                          </Badge>
                          <Badge variant="outline" className="gap-1">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            {activeSprint.items.reduce(
                              (s, it) => s + it.hours,
                              0
                            )}{" "}
                            / {profile.hoursPerWeek}h
                          </Badge>
                        </div>
                        <h2 className="text-lg font-bold text-zinc-950">
                          {activeSprint.goal}
                        </h2>
                        <p className="text-xs text-zinc-600">
                          Demo Day Milestone: {activeSprint.demoDay.title}
                        </p>
                      </div>

                      {activeSprint.demoDay.completed ? (
                        <Badge variant="emerald" className="gap-1 px-3 py-1">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Demo Day Completed (+40 XP)
                        </Badge>
                      ) : (
                        <Button
                          variant="emerald"
                          size="sm"
                          onClick={() =>
                            completeSprintDemoDay(activeSprint.sprint)
                          }
                        >
                          Complete Demo Day (+40 XP)
                        </Button>
                      )}
                    </CardContent>
                  </Card>

                  {/* 4 Kanban Columns (Button-Driven, Accessible) */}
                  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                    {KANBAN_COLUMNS.map((col) => {
                      const colItems = activeSprint.items.filter(
                        (it) => it.status === col.id
                      );
                      return (
                        <div
                          key={col.id}
                          className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-3 space-y-3"
                        >
                          <div className="flex items-center justify-between px-1">
                            <span className="text-xs font-bold uppercase tracking-wider text-zinc-600">
                              {col.label}
                            </span>
                            <Badge variant="outline">{colItems.length}</Badge>
                          </div>

                          {colItems.length === 0 ? (
                            <div className="rounded-xl border border-dashed border-zinc-300 p-4 text-center text-xs text-zinc-500">
                              No items in {col.label}.
                            </div>
                          ) : (
                            <div className="space-y-2.5">
                              {colItems.map((item) => {
                                const currentLvl =
                                  levels[item.skillId ?? ""]?.verifiedLevel ?? 0;

                                return (
                                  <Card key={item.id} className="p-3.5 space-y-2">
                                    <div className="flex items-center justify-between gap-1.5">
                                      <Badge
                                        variant={
                                          item.kind === "ticket"
                                            ? "indigo"
                                            : item.kind === "project"
                                            ? "amber"
                                            : "emerald"
                                        }
                                      >
                                        {item.kind.toUpperCase()}
                                      </Badge>
                                      <span className="text-[11px] font-medium text-zinc-500">
                                        {item.hours}h
                                      </span>
                                    </div>

                                    <div className="text-sm font-semibold text-zinc-900 leading-snug">
                                      {item.title}
                                    </div>
                                    <p className="text-[11px] text-zinc-600">
                                      Done when: {item.doneWhen}
                                    </p>

                                    {item.kind === "learn" &&
                                      renderResourceLinks(item.skillId)}

                                    <div className="flex flex-wrap gap-1.5 pt-2 border-t border-zinc-100">
                                      {item.kind === "ticket" && (
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          onClick={() => {
                                            if (item.status === "todo") {
                                              updateSprintItemStatus(
                                                activeSprint.sprint,
                                                item.id,
                                                "in_progress"
                                              );
                                            }
                                            setOpenTicketId(item.refId);
                                          }}
                                        >
                                          <Code2 className="h-3 w-3" />
                                          Open Ticket
                                        </Button>
                                      )}

                                      {item.kind === "learn" &&
                                        item.status !== "done" && (
                                          <Button
                                            size="sm"
                                            variant="amber"
                                            onClick={() =>
                                              setProofModal({
                                                skillId:
                                                  item.skillId ?? "python",
                                                currentLevel: currentLvl,
                                                sprintNumber:
                                                  activeSprint.sprint,
                                                itemId: item.id,
                                              })
                                            }
                                          >
                                            Mark learned
                                          </Button>
                                        )}

                                      {item.kind === "project" && (
                                        <Link href="/projects">
                                          <Button size="sm" variant="outline">
                                            Open Projects
                                          </Button>
                                        </Link>
                                      )}

                                      {item.status === "todo" && (
                                        <Button
                                          size="sm"
                                          variant="ghost"
                                          onClick={() =>
                                            updateSprintItemStatus(
                                              activeSprint.sprint,
                                              item.id,
                                              "in_progress"
                                            )
                                          }
                                        >
                                          <Play className="h-3 w-3" />
                                          Start
                                        </Button>
                                      )}

                                      {item.status === "in_progress" && (
                                        <Button
                                          size="sm"
                                          variant="ghost"
                                          onClick={() =>
                                            updateSprintItemStatus(
                                              activeSprint.sprint,
                                              item.id,
                                              "in_review"
                                            )
                                          }
                                        >
                                          Submit
                                        </Button>
                                      )}

                                      {item.status !== "done" &&
                                        item.kind !== "learn" && (
                                          <Button
                                            size="sm"
                                            variant="ghost"
                                            onClick={() =>
                                              updateSprintItemStatus(
                                                activeSprint.sprint,
                                                item.id,
                                                "done"
                                              )
                                            }
                                          >
                                            Done
                                          </Button>
                                        )}
                                    </div>
                                  </Card>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ALL 49 PRACTICE TICKETS WORKBENCH */}
      {(tab === "tickets" || sprints.length === 0) && (
        <div className="space-y-4 pt-2">
          {sprints.length === 0 && (
            <div className="border-t border-zinc-200 pt-4">
              <h2 className="text-lg font-bold text-zinc-950">
                Practice Tickets Workbench (All 49 Tickets)
              </h2>
              <p className="text-xs text-zinc-600">
                Test any Python, SQL, JavaScript, HTML/CSS, or design ticket anytime.
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {TYPE_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTypeFilter(f.id)}
                  className={cn(
                    "rounded-xl px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                    typeFilter === f.id
                      ? "bg-indigo-700 text-white"
                      : "bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-50"
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search DL-101, SQL, React..."
                aria-label="Search tickets"
                className="w-full rounded-xl border border-zinc-300 bg-white pl-9 pr-3 py-2 text-xs text-zinc-900"
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {filteredTickets.map((ticket) => {
              const ev = ticketEvidence[ticket.id];
              const passed = ev && ev.score >= 0.7;

              return (
                <Card key={ticket.id} className="flex flex-col justify-between">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Badge variant="indigo">{ticket.id}</Badge>
                        <Badge variant="outline">
                          {ticket.type.toUpperCase()}
                        </Badge>
                        <span className="text-xs text-zinc-500">
                          {getTeamName(ticket.teamId)}
                        </span>
                      </div>
                      {passed && (
                        <Badge variant="emerald" className="gap-1">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          {Math.round(ev.score * 100)}%
                        </Badge>
                      )}
                    </div>
                    <CardTitle className="text-base pt-1">
                      {ticket.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-xs text-zinc-600 line-clamp-2">
                      {ticket.context}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap gap-1">
                        {ticket.skillIds.map((sid) => (
                          <Badge key={sid} variant="default">
                            {SKILL_MAP[sid]?.name ?? sid}
                          </Badge>
                        ))}
                        <Badge variant="outline" className="gap-1">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {ticket.estimatedMinutes}m
                        </Badge>
                      </div>

                      <Button
                        size="sm"
                        onClick={() => setOpenTicketId(ticket.id)}
                        className="gap-1.5"
                      >
                        <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                        {ev ? "Reopen" : "Open Ticket"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* Proof Check Modal */}
      {proofModal && (
        <ProofCheckModal
          skillId={proofModal.skillId}
          currentLevel={proofModal.currentLevel}
          sprintNumber={proofModal.sprintNumber}
          itemId={proofModal.itemId}
          onClose={() => setProofModal(null)}
        />
      )}
    </div>
  );
}
