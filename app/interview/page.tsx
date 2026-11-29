"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Award,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Loader2,
  MessageSquare,
  Mic,
  Send,
} from "lucide-react";
import { PREP_GUIDES, ROLE_MAP, ROLES, SKILL_MAP } from "@/lib/data";
import { hireReadiness, skillLevels } from "@/lib/engine";
import { useDayOneStore } from "@/lib/store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PersonaAvatar } from "@/components/ai/PersonaAvatar";
import { HowAiDecided } from "@/components/ai/HowAiDecided";
import { cn } from "@/lib/utils";
import type { AuditPayload } from "@/lib/types";

type InterviewMode = "technical" | "hr" | "mixed" | "promotion";

const HR_QUESTIONS = [
  "Tell me about a technical concept or bug you struggled with recently and how you resolved it.",
  "How do you prioritize tasks when university exams or deadlines collide with project work?",
  "Walk me through a project or ticket you are proud of and what trade-offs you made.",
  "Describe a time you received critical feedback on your work. How did you respond?",
  "Why does this engineering role interest you for your first full-time job or internship?",
];

interface EvalResult {
  question: string;
  topic: string;
  score: number;
  strengths: string[];
  improvements: string[];
  modelAnswerOutline: string;
  followUp: string | null;
}

export default function InterviewPage() {
  const profile = useDayOneStore((s) => s.profile);
  const activeExampleId = useDayOneStore((s) => s.activeExampleId);
  const ticketEvidence = useDayOneStore((s) => s.ticketEvidence);
  const proofChecks = useDayOneStore((s) => s.proofChecks);
  const recordInterviewHighScore = useDayOneStore(
    (s) => s.recordInterviewHighScore
  );
  const setPromotionPassed = useDayOneStore((s) => s.setPromotionPassed);
  const addRevisionItemToNextSprint = useDayOneStore(
    (s) => s.addRevisionItemToNextSprint
  );

  const role =
    profile && profile.goalRoleId !== "not_sure" && ROLE_MAP[profile.goalRoleId]
      ? ROLE_MAP[profile.goalRoleId]!
      : ROLES[0]!;

  const prepGuide = PREP_GUIDES.find((g) => g.roleId === role.id) ?? PREP_GUIDES[0]!;
  const allResources = useMemo(() => {
    const map = new Map<string, { title: string; url: string }>();
    for (const sk of Object.values(SKILL_MAP)) {
      for (const r of sk.resources) {
        map.set(r.id, { title: r.title, url: r.url });
      }
    }
    return map;
  }, []);

  const levels = skillLevels(
    Object.values(ticketEvidence),
    profile?.selfRatings ?? {},
    Object.keys(SKILL_MAP),
    proofChecks
  );
  const readiness = hireReadiness(levels, role);
  const promotionUnlocked = readiness >= 80;

  const [mode, setMode] = useState<InterviewMode>("technical");
  const [questionIdx, setQuestionIdx] = useState(0);
  const [answer, setAnswer] = useState("");
  const [evaluating, setEvaluating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<EvalResult[]>([]);
  const [lastAudit, setLastAudit] = useState<AuditPayload | null>(null);
  const [revisionAdded, setRevisionAdded] = useState(false);

  const completedTickets = Object.values(ticketEvidence).filter(
    (e) => e.score >= 0.7
  );

  const questions = useMemo(() => {
    const techTopics = role.interviewTopics.slice(0, 5);
    const ticketPrompts = completedTickets.map(
      (t) =>
        `In ticket ${t.ticketId}, how did you handle edge cases and verify correctness for ${t.skillIds.join(", ")}?`
    );

    if (mode === "hr") {
      return HR_QUESTIONS.map((q) => ({ prompt: q, topic: "Communication & Ownership" }));
    }
    if (mode === "mixed") {
      return [
        { prompt: `Explain ${techTopics[0] ?? role.title} simply with a real example.`, topic: techTopics[0] ?? role.title },
        { prompt: HR_QUESTIONS[0]!, topic: "Debugging & Growth" },
        { prompt: `How would you evaluate or test ${techTopics[1] ?? "core logic"} in production?`, topic: techTopics[1] ?? "Testing" },
        { prompt: HR_QUESTIONS[1]!, topic: "Prioritization" },
        { prompt: `What trade-offs matter most for ${techTopics[2] ?? role.title}?`, topic: techTopics[2] ?? role.title },
      ];
    }
    if (mode === "promotion") {
      const combined = [
        ...ticketPrompts.slice(0, 2).map((p) => ({ prompt: p, topic: "Shipped Tickets" })),
        ...techTopics.map((tp) => ({
          prompt: `Promotion Panel (Riya & Arjun): Deep-dive on ${tp} — how does it apply to ${role.title}?`,
          topic: tp,
        })),
      ];
      return combined.slice(0, 5);
    }

    return techTopics.map((tp) => ({
      prompt: `Explain ${tp} and share a concrete example or edge case.`,
      topic: tp,
    }));
  }, [mode, role.interviewTopics, role.title, completedTickets]);

  const currentQuestion = questions[questionIdx];
  const sessionDone = results.length >= 5;
  const avgScore =
    results.length > 0
      ? Math.round(
          (results.reduce((s, r) => s + r.score, 0) / results.length) * 10
        ) / 10
      : 0;

  const handleResetSession = (nextMode: InterviewMode) => {
    setMode(nextMode);
    setQuestionIdx(0);
    setAnswer("");
    setResults([]);
    setError(null);
    setRevisionAdded(false);
  };

  const handleSubmitAnswer = async () => {
    if (!currentQuestion || !answer.trim()) return;
    setEvaluating(true);
    setError(null);
    try {
      const res = await fetch("/api/interview/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          roleId: role.id,
          question: currentQuestion.prompt,
          answer,
          completedTicketIds: completedTickets.map((t) => t.ticketId),
          profile,
          exampleId: activeExampleId,
        }),
      });
      const json = (await res.json()) as {
        data?: Omit<EvalResult, "question" | "topic">;
        meta?: AuditPayload;
        error?: string;
        demoMode?: boolean;
      };
      if (!res.ok || json.demoMode || !json.data) {
        setError(json.error || "Unable to evaluate answer right now.");
        return;
      }

      if (json.data.score >= 7) {
        recordInterviewHighScore();
      }
      setLastAudit(json.meta ?? null);

      const nextResults: EvalResult[] = [
        ...results,
        {
          question: currentQuestion.prompt,
          topic: currentQuestion.topic,
          ...json.data,
        },
      ];
      setResults(nextResults);
      setAnswer("");

      if (nextResults.length >= 5 && mode === "promotion") {
        const finalAvg =
          nextResults.reduce((s, r) => s + r.score, 0) / nextResults.length;
        if (finalAvg >= 7) {
          setPromotionPassed();
        }
      }
    } catch {
      setError("Network error evaluating answer. Please retry.");
    } finally {
      setEvaluating(false);
    }
  };

  const weakTopics = results.filter((r) => r.score < 7).map((r) => r.topic);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e3e0d8] pb-4">
        <div>
          <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-indigo-700 mb-1">
            <Mic className="h-3.5 w-3.5" aria-hidden="true" />
            Interview Practice Room · {role.title}
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
            Interview Practice &amp; Prep Guide
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            5-question practice sessions with Riya &amp; Arjun, available from
            day one.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-xl border border-zinc-200 bg-white p-1">
          {(["technical", "hr", "mixed"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => handleResetSession(m)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-medium capitalize cursor-pointer",
                mode === m
                  ? "bg-indigo-700 text-white"
                  : "text-zinc-600 hover:text-zinc-950"
              )}
            >
              {m}
            </button>
          ))}
          <button
            type="button"
            disabled={!promotionUnlocked}
            title={
              promotionUnlocked
                ? "Ready for Promotion Interview!"
                : `Unlocks at 80% Hire Readiness (currently ${readiness}%)`
            }
            onClick={() => handleResetSession("promotion")}
            className={cn(
              "rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
              mode === "promotion"
                ? "bg-amber-600 text-white"
                : "text-amber-800 bg-amber-50"
            )}
          >
            Promotion ({readiness}%/80%)
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Practice Session */}
        <div className="lg:col-span-7 space-y-4">
          {!profile ? (
            <Card>
              <CardContent className="py-8 text-center space-y-3">
                <p className="text-sm text-zinc-600">
                  Join DayOne Labs to personalize interview questions to your
                  target role and completed tickets.
                </p>
                <Link href="/join">
                  <Button>Join DayOne Labs</Button>
                </Link>
              </CardContent>
            </Card>
          ) : sessionDone ? (
            <Card className="border-indigo-200">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Session Complete</span>
                  <Badge variant={avgScore >= 7 ? "emerald" : "amber"}>
                    Average: {avgScore}/10
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {mode === "promotion" && (
                  <div
                    className={
                      avgScore >= 7
                        ? "rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950 flex items-center gap-2"
                        : "rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950"
                    }
                  >
                    {avgScore >= 7 ? (
                      <>
                        <Award className="h-5 w-5 text-emerald-700" />
                        <span>
                          <strong>Promotion Approved!</strong> You earned your
                          full {role.title} title!
                        </span>
                      </>
                    ) : (
                      <span>
                        <strong>Not yet:</strong> Average {avgScore}/10 (need 7+).
                        Weak topics can be added to your next sprint with zero
                        penalty.
                      </span>
                    )}
                  </div>
                )}

                <div className="space-y-2">
                  <div className="text-xs font-semibold uppercase text-zinc-500">
                    Weakest Topics to Sharpen
                  </div>
                  {weakTopics.length === 0 ? (
                    <p className="text-sm text-emerald-700 font-medium">
                      Great run! Every answer scored 7+/10.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {weakTopics.map((wt, i) => (
                        <Badge key={i} variant="amber">
                          {wt}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2.5">
                  {weakTopics.length > 0 && !revisionAdded && (
                    <Button
                      variant="amber"
                      size="sm"
                      onClick={() => {
                        addRevisionItemToNextSprint(
                          role.skills[0]?.skillId ?? "python",
                          weakTopics[0] ?? role.title
                        );
                        setRevisionAdded(true);
                      }}
                    >
                      Add revision items to next sprint
                    </Button>
                  )}
                  {revisionAdded && (
                    <Badge variant="emerald">Added to next sprint!</Badge>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleResetSession(mode)}
                  >
                    Start New Session
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <PersonaAvatar persona="riya" size="sm" />
                    <CardTitle className="text-base">
                      Question {questionIdx + 1} of 5
                    </CardTitle>
                  </div>
                  <Badge variant="outline">{currentQuestion?.topic}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm font-medium text-zinc-900 leading-relaxed">
                  {currentQuestion?.prompt}
                </p>

                <textarea
                  rows={5}
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Write your interview answer clearly (aim for 2-4 sentences + an example)..."
                  aria-label="Your interview answer"
                  className="w-full rounded-xl border border-zinc-300 bg-white p-3.5 text-sm text-zinc-900"
                />

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950"
                  >
                    {error}
                  </div>
                )}

                <div className="flex items-center justify-between gap-2">
                  <Button
                    disabled={evaluating || !answer.trim()}
                    onClick={() => void handleSubmitAnswer()}
                    className="gap-1.5"
                  >
                    {evaluating ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    Evaluate Answer
                  </Button>

                  {results.length > questionIdx && (
                    <Button
                      variant="amber"
                      onClick={() => setQuestionIdx((i) => Math.min(4, i + 1))}
                    >
                      Next Question
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Feedback history */}
          {results.map((r, idx) => (
            <Card key={idx} className="border-zinc-200">
              <CardContent className="pt-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-zinc-900">
                    Q{idx + 1}: {r.topic}
                  </span>
                  <Badge variant={r.score >= 7 ? "emerald" : "amber"}>
                    {r.score}/10
                  </Badge>
                </div>
                <div className="text-emerald-800 space-y-0.5">
                  {r.strengths.map((s, i) => (
                    <div key={i} className="flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>{s}</span>
                    </div>
                  ))}
                </div>
                <div className="text-zinc-700">
                  <strong>Improve:</strong> {r.improvements.join(" ")}
                </div>
                <div className="rounded-lg bg-zinc-50 p-2.5 text-zinc-700">
                  <strong>Model Outline:</strong> {r.modelAnswerOutline}
                </div>
                {r.followUp && (
                  <div className="flex items-center gap-1.5 text-indigo-800 font-medium">
                    <MessageSquare className="h-3.5 w-3.5" />
                    Follow-up: {r.followUp}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
          <HowAiDecided audit={lastAudit} />
        </div>

        {/* Prep Guide Panel */}
        <div className="lg:col-span-5">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-indigo-700" />
                India Prep Guide • {role.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <div className="font-semibold uppercase tracking-wider text-zinc-500">
                  Typical Interview Rounds in India
                </div>
                <ul className="space-y-1.5 text-zinc-700">
                  {prepGuide.roundsIndia.map((r, i) => (
                    <li
                      key={i}
                      className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5"
                    >
                      {r}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-1.5">
                <div className="font-semibold uppercase tracking-wider text-zinc-500">
                  Top 10 Interview Topics
                </div>
                <ol className="list-decimal pl-4 space-y-1 text-zinc-700">
                  {prepGuide.top10Topics.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ol>
              </div>

              <div className="space-y-1.5">
                <div className="font-semibold uppercase tracking-wider text-zinc-500">
                  Free Curated Resources
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {prepGuide.resourceIds.map((rid) => {
                    const res = allResources.get(rid);
                    if (!res) return null;
                    return (
                      <a
                        key={rid}
                        href={res.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-indigo-700 font-medium hover:bg-indigo-50"
                      >
                        {res.title}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
