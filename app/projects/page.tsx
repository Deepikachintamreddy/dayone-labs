"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  FolderPlus,
  Loader2,
  Send,
} from "lucide-react";
import { ROLE_MAP, ROLES, SKILL_MAP } from "@/lib/data";
import { useDayOneStore } from "@/lib/store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PersonaAvatar } from "@/components/ai/PersonaAvatar";
import { HowAiDecided } from "@/components/ai/HowAiDecided";
import { cn } from "@/lib/utils";
import type { AuditPayload, ProjectProgress } from "@/lib/types";

const SLOT_LABELS: Record<ProjectProgress["slot"], string> = {
  confidence: "Confidence Builder",
  gap_closer: "Gap Closer",
  stretch: "Stretch Deliverable",
};

export default function ProjectsPage() {
  const profile = useDayOneStore((s) => s.profile);
  const activeExampleId = useDayOneStore((s) => s.activeExampleId);
  const ticketEvidence = useDayOneStore((s) => s.ticketEvidence);
  const projects = useDayOneStore((s) => s.projects);
  const sprints = useDayOneStore((s) => s.sprints);

  const setProjects = useDayOneStore((s) => s.setProjects);
  const updateProject = useDayOneStore((s) => s.updateProject);
  const appendProjectToSprint = useDayOneStore((s) => s.appendProjectToSprint);
  const addMessage = useDayOneStore((s) => s.addMessage);

  const roleId =
    profile && profile.goalRoleId !== "not_sure" && ROLE_MAP[profile.goalRoleId]
      ? profile.goalRoleId
      : ROLES[0]!.id;
  const role = ROLE_MAP[roleId]!;

  const [levelFilter, setLevelFilter] = useState<
    "all" | "beginner" | "intermediate" | "advanced"
  >("all");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [assignAudit, setAssignAudit] = useState<AuditPayload | null>(null);
  const [sprintNotice, setSprintNotice] = useState<string | null>(null);

  // Submission state
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [repoUrl, setRepoUrl] = useState("");
  const [description, setDescription] = useState("");
  const [fact1, setFact1] = useState("");
  const [fact2, setFact2] = useState("");
  const [fact3, setFact3] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [reviewAudit, setReviewAudit] = useState<AuditPayload | null>(null);

  const assignProjects = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/projects/assign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile,
          roleId: role.id,
          ticketEvidence,
          exampleId: activeExampleId,
        }),
      });
      const json = (await res.json()) as {
        data?: {
          projects: Array<Omit<ProjectProgress, "status">>;
        };
        meta?: AuditPayload;
        error?: string;
        demoMode?: boolean;
      };
      if (!res.ok || json.demoMode || !json.data) {
        setError(
          json.error || "Unable to assign tailored projects right now."
        );
        return;
      }
      const hydrated: ProjectProgress[] = json.data.projects.map((p) => {
        const existing = projects.find((e) => e.projectId === p.projectId);
        return existing ? { ...p, ...existing } : { ...p, status: "not_started" };
      });
      setProjects(hydrated);
      setAssignAudit(json.meta ?? null);
    } catch {
      setError("Network error loading projects.");
    } finally {
      setLoading(false);
    }
  }, [profile, role.id, ticketEvidence, activeExampleId, projects, setProjects]);

  useEffect(() => {
    if (profile && projects.length === 0 && !loading) {
      void assignProjects();
    }
  }, [profile, projects.length, loading, assignProjects]);

  const roleIdeaLevels = useMemo(
    () =>
      Object.fromEntries(role.projectIdeas.map((p) => [p.id, p.level])) as Record<
        string,
        "beginner" | "intermediate" | "advanced"
      >,
    [role.projectIdeas]
  );

  if (!profile) {
    return (
      <Card>
        <CardContent className="py-10 text-center space-y-4">
          <h1 className="text-xl font-bold text-zinc-950">Assigned Projects</h1>
          <p className="text-sm text-zinc-600">
            Join DayOne Labs to receive 3 personalized portfolio projects.
          </p>
          <Link href="/join">
            <Button>Join DayOne Labs</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const visibleProjects = projects.filter((p) => {
    if (levelFilter === "all") return true;
    const ideaLvl =
      roleIdeaLevels[p.projectId] ??
      (p.slot === "confidence"
        ? "beginner"
        : p.slot === "gap_closer"
        ? "intermediate"
        : "advanced");
    return ideaLvl === levelFilter;
  });

  const handleSubmitProject = async (proj: ProjectProgress) => {
    setReviewing(true);
    setError(null);
    try {
      const res = await fetch("/api/projects/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          project: {
            projectId: proj.projectId,
            title: proj.title,
            acceptanceCriteria: proj.acceptanceCriteria,
          },
          repoUrl,
          description,
          factsBuilt: [fact1, fact2, fact3].filter((f) => f.trim().length > 0),
          profile: { id: profile.id, name: profile.name },
          exampleId: activeExampleId,
        }),
      });
      const json = (await res.json()) as {
        data?: ProjectProgress["reviewFeedback"];
        meta?: AuditPayload;
        error?: string;
        demoMode?: boolean;
      };
      if (!res.ok || json.demoMode || !json.data) {
        setError(json.error || "Unable to review project submission.");
        return;
      }

      setReviewAudit(json.meta ?? null);
      const isApproved = json.data.verdict === "approved";
      updateProject(proj.projectId, {
        status: isApproved ? "approved" : "submitted",
        repoUrl,
        description,
        reviewFeedback: json.data,
      });

      if (isApproved) {
        addMessage({
          channel: "kudos",
          sender: "arjun",
          senderName: "Arjun",
          text: `Approved project "${proj.title}" (${repoUrl})! +100 XP earned for your Verified Skill Record.`,
        });
      }
      setSubmittingId(null);
    } catch {
      setError("Network error submitting project.");
    } finally {
      setReviewing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e3e0d8] pb-4">
        <div>
          <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-indigo-700 mb-1">
            <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
            Portfolio Deliverables · {role.title}
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
            Assigned Projects
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Three tailored builds: a confidence builder, a gap closer, and a
            stretch project reviewed against real acceptance criteria.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          disabled={loading}
          onClick={() => void assignProjects()}
        >
          {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          Refresh Assignments
        </Button>
      </div>

      {/* Level Filter */}
      <div className="flex flex-wrap items-center gap-2">
        {(["all", "beginner", "intermediate", "advanced"] as const).map((lvl) => (
          <button
            key={lvl}
            type="button"
            onClick={() => setLevelFilter(lvl)}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-xs font-medium capitalize cursor-pointer",
              levelFilter === lvl
                ? "bg-indigo-700 text-white"
                : "bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-50"
            )}
          >
            {lvl}
          </button>
        ))}
      </div>

      {sprintNotice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {sprintNotice}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
        >
          {error}
        </div>
      )}

      {loading && projects.length === 0 ? (
        <div className="h-44 animate-pulse rounded-2xl bg-zinc-100 p-6 text-sm text-zinc-500">
          Meera is selecting 3 projects tailored to your skill gaps...
        </div>
      ) : (
        <div className="space-y-5">
          {visibleProjects.map((proj) => (
            <Card key={proj.projectId}>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="indigo">{SLOT_LABELS[proj.slot]}</Badge>
                    <Badge variant="outline" className="gap-1">
                      <Clock className="h-3 w-3" />
                      {proj.estimatedHours}h
                    </Badge>
                    <Badge
                      variant={
                        proj.status === "approved"
                          ? "emerald"
                          : proj.status === "submitted"
                          ? "amber"
                          : "outline"
                      }
                      className="capitalize"
                    >
                      {proj.status.replace("_", " ")}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {sprints.length > 0 && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          const spNum = appendProjectToSprint(
                            proj.projectId,
                            proj.title,
                            proj.estimatedHours
                          );
                          setSprintNotice(
                            spNum > 0
                              ? `Added "${proj.title}" to Sprint ${spNum}!`
                              : "Build a Sprint Plan on /board first."
                          );
                        }}
                        className="gap-1"
                      >
                        <FolderPlus className="h-3.5 w-3.5" />
                        Add to sprint
                      </Button>
                    )}

                    {proj.status !== "approved" && (
                      <Button
                        size="sm"
                        onClick={() => {
                          setSubmittingId(
                            submittingId === proj.projectId
                              ? null
                              : proj.projectId
                          );
                          setRepoUrl(proj.repoUrl ?? "");
                          setDescription(proj.description ?? "");
                        }}
                      >
                        {submittingId === proj.projectId
                          ? "Hide Form"
                          : "Submit Repo"}
                      </Button>
                    )}
                  </div>
                </div>
                <CardTitle className="text-lg pt-1">{proj.title}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-zinc-700">{proj.whyForYou}</p>

                <div className="flex flex-wrap gap-1.5">
                  {proj.skillsCovered.map((sid) => (
                    <Badge key={sid} variant="default">
                      {SKILL_MAP[sid]?.name ?? sid}
                    </Badge>
                  ))}
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-xl bg-zinc-50 p-3.5 space-y-1.5">
                    <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                      Build Steps
                    </div>
                    <ol className="list-decimal pl-4 text-xs text-zinc-700 space-y-1">
                      {proj.steps.map((st, idx) => (
                        <li key={idx}>{st}</li>
                      ))}
                    </ol>
                  </div>

                  <div className="rounded-xl bg-zinc-50 p-3.5 space-y-1.5">
                    <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                      Acceptance Criteria
                    </div>
                    <ul className="list-disc pl-4 text-xs text-zinc-700 space-y-1">
                      {proj.acceptanceCriteria.map((ac, idx) => (
                        <li key={idx}>{ac}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Submission Form */}
                {submittingId === proj.projectId && (
                  <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-3">
                    <div className="text-sm font-semibold text-zinc-950">
                      Submit Public GitHub Repo for Arjun&apos;s Review
                    </div>
                    <div className="grid gap-3">
                      <input
                        type="url"
                        value={repoUrl}
                        onChange={(e) => setRepoUrl(e.target.value)}
                        placeholder="https://github.com/username/project-repo"
                        aria-label="Public GitHub repository URL"
                        className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
                      />
                      <textarea
                        rows={3}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Describe what you built and how it satisfies each acceptance criterion..."
                        aria-label="Project build description"
                        className="w-full rounded-xl border border-zinc-300 bg-white p-3 text-sm text-zinc-900"
                      />
                      <div className="text-xs font-medium text-zinc-700">
                        3 grounded facts for Riya&apos;s resume bullets (optional,
                        no invented numbers):
                      </div>
                      <div className="grid gap-2 sm:grid-cols-3">
                        <input
                          type="text"
                          value={fact1}
                          onChange={(e) => setFact1(e.target.value)}
                          placeholder="1. Problem solved"
                          className="rounded-xl border border-zinc-300 bg-white px-3 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          value={fact2}
                          onChange={(e) => setFact2(e.target.value)}
                          placeholder="2. Stack / method used"
                          className="rounded-xl border border-zinc-300 bg-white px-3 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          value={fact3}
                          onChange={(e) => setFact3(e.target.value)}
                          placeholder="3. Test / output verified"
                          className="rounded-xl border border-zinc-300 bg-white px-3 py-1.5 text-xs"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <Button
                        disabled={reviewing || !repoUrl.trim() || !description.trim()}
                        onClick={() => void handleSubmitProject(proj)}
                        className="gap-1.5"
                      >
                        {reviewing ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Send className="h-4 w-4" />
                        )}
                        Submit for Arjun Review
                      </Button>
                    </div>
                  </div>
                )}

                {/* Arjun Review Feedback & Riya Resume Bullets */}
                {proj.reviewFeedback && (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <PersonaAvatar persona="arjun" size="sm" />
                        <span className="text-sm font-semibold text-zinc-950">
                          Arjun&apos;s Project Review
                        </span>
                      </div>
                      <Badge
                        variant={
                          proj.reviewFeedback.verdict === "approved"
                            ? "emerald"
                            : "amber"
                        }
                      >
                        {proj.reviewFeedback.verdict === "approved"
                          ? "Approved (+100 XP)"
                          : "Changes Requested"}
                      </Badge>
                    </div>

                    {proj.repoUrl && (
                      <a
                        href={proj.repoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700 hover:underline"
                      >
                        {proj.repoUrl}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}

                    <div className="text-xs text-zinc-800 space-y-1">
                      {proj.reviewFeedback.metCriteria.map((m, i) => (
                        <div key={i} className="flex items-center gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                          <span>{m}</span>
                        </div>
                      ))}
                      <p className="pt-1 text-zinc-600">
                        <strong>Next improvement:</strong>{" "}
                        {proj.reviewFeedback.nextImprovement}
                      </p>
                    </div>

                    {proj.reviewFeedback.resumeBullets &&
                      proj.reviewFeedback.resumeBullets.length > 0 && (
                        <div className="rounded-xl border border-amber-200 bg-white p-3 space-y-1.5">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                            <FileText className="h-3.5 w-3.5 text-amber-700" />
                            Riya&apos;s Grounded Resume Bullets
                          </div>
                          <ul className="list-disc pl-4 text-xs text-zinc-700 space-y-1">
                            {proj.reviewFeedback.resumeBullets.map((b, idx) => (
                              <li key={idx}>{b}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                    <HowAiDecided audit={reviewAudit} />
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
          <HowAiDecided audit={assignAudit} />
        </div>
      )}
    </div>
  );
}
