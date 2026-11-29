"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import confetti from "canvas-confetti";
import {
  CheckCircle2,
  Clock,
  Code2,
  GitPullRequest,
  HelpCircle,
  Loader2,
  Play,
  Sparkles,
  Terminal,
  X,
  XCircle,
} from "lucide-react";
import { SKILL_MAP, TICKET_MAP, getTeamName } from "@/lib/data";
import { hashInput, readClientAiCache, writeClientAiCache } from "@/lib/ai/cache";
import { gradeTicket } from "@/lib/engine";
import {
  buildHtmlSrcDoc,
  runHtmlTicket,
  runJsTicket,
  runPythonTicket,
  runSqlTicket,
  runWrittenChecks,
} from "@/lib/runner";
import { useDayOneStore } from "@/lib/store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { HowAiDecided } from "@/components/ai/HowAiDecided";
import { PersonaAvatar } from "@/components/ai/PersonaAvatar";
import type {
  AuditPayload,
  RunnerResult,
  Ticket,
  TicketEvidence,
} from "@/lib/types";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="h-64 w-full animate-pulse rounded-xl border border-zinc-200 bg-zinc-100 p-4 text-xs text-zinc-500">
      Loading code editor...
    </div>
  ),
});

interface BriefResponse {
  data: { brief: string; whyRelevant: string };
  meta: AuditPayload;
}

interface HintResponse {
  data: { hint: string; guidingQuestion: string; conceptTag: string };
  meta: AuditPayload;
}

interface ReviewResponse {
  data: {
    verdict: "approved" | "changes_requested";
    score: number;
    summary: string;
    goodThings: string[];
    improvements: Array<{ line?: number; comment: string }>;
    conceptToRevise: string | null;
  };
  meta: AuditPayload;
}

function monacoLanguage(type: Ticket["type"]): string {
  if (type === "python") return "python";
  if (type === "sql") return "sql";
  if (type === "javascript") return "javascript";
  if (type === "html") return "html";
  return "markdown";
}

export function TicketDrawer({
  ticketId,
  onClose,
  onCompleted,
}: {
  ticketId: string;
  onClose: () => void;
  onCompleted?: (evidence: TicketEvidence) => void;
}) {
  const ticket = TICKET_MAP[ticketId];
  const profile = useDayOneStore((s) => s.profile);
  const activeExampleId = useDayOneStore((s) => s.activeExampleId);
  const recordTicketAttempt = useDayOneStore((s) => s.recordTicketAttempt);
  const maybeUnlockInsight = useDayOneStore((s) => s.maybeUnlockInsight);
  const addMessage = useDayOneStore((s) => s.addMessage);

  const [code, setCode] = useState(ticket?.starterCode ?? "");
  const [simpleEditor, setSimpleEditor] = useState(false);
  const [runningTests, setRunningTests] = useState(false);
  const [testResult, setTestResult] = useState<RunnerResult | null>(null);

  const [briefData, setBriefData] = useState<BriefResponse | null>(null);
  const [briefLoading, setBriefLoading] = useState(false);

  const [hintsUsed, setHintsUsed] = useState(0);
  const [hintLoading, setHintLoading] = useState(false);
  const [hintData, setHintData] = useState<HintResponse | null>(null);

  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewData, setReviewData] = useState<ReviewResponse | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    if (!ticket) return;
    setCode(ticket.starterCode);
    setTestResult(null);
    setHintsUsed(0);
    setHintData(null);
    setReviewData(null);
    setAiError(null);
  }, [ticket]);

  const loadBrief = useCallback(async () => {
    if (!ticket || !profile) return;
    setBriefLoading(true);
    const cacheKey = hashInput({
      task: "brief",
      ticketId: ticket.id,
      branch: profile.branch,
      exp: profile.experienceLevel,
    });
    const cached = readClientAiCache<BriefResponse>(cacheKey);
    if (cached) {
      setBriefData(cached);
      setBriefLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/ticket/brief", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticketId: ticket.id,
          profile,
          exampleId: activeExampleId,
        }),
      });
      if (res.ok) {
        const payload = (await res.json()) as Partial<BriefResponse> & {
          demoMode?: boolean;
        };
        if (!payload.demoMode && payload.data && payload.meta) {
          const validPayload = payload as BriefResponse;
          writeClientAiCache(cacheKey, validPayload);
          setBriefData(validPayload);
        }
      }
    } catch {
      // Non-blocking: original ticket context remains displayed
    } finally {
      setBriefLoading(false);
    }
  }, [ticket, profile, activeExampleId]);

  useEffect(() => {
    void loadBrief();
  }, [loadBrief]);

  const previewSrcDoc = useMemo(() => {
    if (!ticket || ticket.type !== "html") return "";
    return buildHtmlSrcDoc(code);
  }, [ticket, code]);

  if (!ticket) return null;

  const isWritten = ticket.type === "written" || ticket.type === "design";
  const wordCount = code.trim().split(/\s+/).filter(Boolean).length;

  const executeTests = async (): Promise<RunnerResult> => {
    setRunningTests(true);
    try {
      const ht = ticket.hiddenTests;
      let res: RunnerResult;
      if (ht.kind === "python") {
        res = await runPythonTicket(code, ht);
      } else if (ht.kind === "sql") {
        res = await runSqlTicket(code, ht);
      } else if (ht.kind === "javascript") {
        res = await runJsTicket(code, ht);
      } else if (ht.kind === "html") {
        if (!iframeRef.current) {
          res = {
            passed: 0,
            total: ht.checks.length,
            results: [],
            stdout: "",
            error: "Live preview frame not ready.",
          };
        } else {
          res = await runHtmlTicket(iframeRef.current, code, ht);
        }
      } else {
        res = runWrittenChecks(code, ht);
      }
      setTestResult(res);
      return res;
    } finally {
      setRunningTests(false);
    }
  };

  const handleAskArjun = async () => {
    setHintLoading(true);
    setAiError(null);
    const currentResults = testResult ?? (await executeTests());
    try {
      const res = await fetch("/api/mentor/hint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticketId: ticket.id,
          code,
          hintsUsed,
          testResults: currentResults.results,
          profile,
          exampleId: activeExampleId,
        }),
      });
      const json = (await res.json()) as Partial<HintResponse> & {
        error?: string;
        demoMode?: boolean;
      };
      if (!res.ok || json.demoMode || !json.data) {
        setAiError(json.error || "Unable to get Arjun's hint right now.");
        return;
      }
      setHintsUsed((h) => h + 1);
      setHintData(json as HintResponse);
    } catch {
      setAiError("Network error requesting Arjun's hint. Please retry.");
    } finally {
      setHintLoading(false);
    }
  };

  const handleSubmitReview = async () => {
    setReviewLoading(true);
    setAiError(null);
    const currentResults = testResult ?? (await executeTests());
    try {
      const res = await fetch("/api/review/code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticketId: ticket.id,
          code,
          hintsUsed,
          passedTests: currentResults.passed,
          totalTests: currentResults.total,
          testResults: currentResults.results,
          profile,
          exampleId: activeExampleId,
        }),
      });
      const json = (await res.json()) as Partial<ReviewResponse> & {
        error?: string;
        demoMode?: boolean;
      };
      if (!res.ok || json.demoMode || !json.data) {
        setAiError(json.error || "Unable to complete code review right now.");
        // Still record deterministic evidence if tests ran
        const fallbackScore = gradeTicket(
          { passed: currentResults.passed, total: currentResults.total },
          hintsUsed
        );
        const ev: TicketEvidence = {
          ticketId: ticket.id,
          skillIds: ticket.skillIds,
          level: ticket.level,
          passedTests: currentResults.passed,
          totalTests: currentResults.total,
          hintsUsed,
          score: fallbackScore,
          verdict:
            currentResults.total > 0 && currentResults.passed >= currentResults.total
              ? "approved"
              : "changes_requested",
          attempts: 1,
          passedAt: fallbackScore >= 0.7 ? new Date().toISOString() : undefined,
          lastAttemptAt: new Date().toISOString(),
        };
        recordTicketAttempt(ev);
        onCompleted?.(ev);
        return;
      }

      const validReview = json as ReviewResponse;
      setReviewData(validReview);

      const ev: TicketEvidence = {
        ticketId: ticket.id,
        skillIds: ticket.skillIds,
        level: ticket.level,
        passedTests: currentResults.passed,
        totalTests: currentResults.total,
        hintsUsed,
        score: validReview.data.score,
        verdict: validReview.data.verdict,
        attempts: 1,
        firstTryApproved:
          validReview.data.verdict === "approved" && hintsUsed === 0,
        passedAt:
          validReview.data.score >= 0.7 ? new Date().toISOString() : undefined,
        lastAttemptAt: new Date().toISOString(),
      };
      recordTicketAttempt(ev);
      if (validReview.data.score >= 0.7) {
        maybeUnlockInsight(ticket.id);
        if (profile) {
          void fetch("/api/kudos", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              eventType: "ticket_passed",
              facts: {
                studentName: profile.name,
                ticketId: ticket.id,
                passedTests: currentResults.passed,
                totalTests: currentResults.total,
                skillName: SKILL_MAP[ticket.skillIds[0] ?? ""]?.name ?? ticket.skillIds[0],
                newLevel: ticket.level,
              },
              profileId: profile.id,
              exampleId: activeExampleId,
            }),
          })
            .then((r) => r.json())
            .then((kJson: { data?: { message: string }; demoMode?: boolean }) => {
              if (!kJson.demoMode && kJson.data?.message) {
                addMessage({
                  channel: "kudos",
                  sender: "meera",
                  senderName: "Meera",
                  text: kJson.data.message,
                });
              }
            })
            .catch(() => undefined);
        }
        const reduced =
          typeof window !== "undefined" &&
          window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (!reduced) {
          void confetti({
            particleCount: 45,
            spread: 55,
            origin: { y: 0.7 },
          });
        }
      }
      onCompleted?.(ev);
    } catch {
      setAiError("Network error submitting review. Please retry.");
    } finally {
      setReviewLoading(false);
    }
  };

  return (
    <aside
      aria-label={`Ticket ${ticket.id} drawer`}
      className="fixed inset-y-0 right-0 z-40 flex w-full max-w-2xl flex-col border-l border-zinc-200 bg-white shadow-2xl"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-zinc-200 px-5 py-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="indigo">{ticket.id}</Badge>
            <Badge variant="outline">{getTeamName(ticket.teamId)}</Badge>
            <Badge variant="outline">Level {ticket.level}</Badge>
            <Badge variant="outline" className="gap-1">
              <Clock className="h-3 w-3" aria-hidden="true" />
              {ticket.estimatedMinutes}m
            </Badge>
          </div>
          <h2 className="text-lg font-bold text-zinc-950 leading-snug">
            {ticket.title}
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {ticket.skillIds.map((sid) => (
              <Badge key={sid} variant="default">
                {SKILL_MAP[sid]?.name ?? sid}
              </Badge>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close ticket drawer"
          className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
        {/* Workplace Brief */}
        <div className="rounded-2xl border border-zinc-200 bg-zinc-50/80 p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <PersonaAvatar persona="arjun" size="sm" />
              <span className="text-xs font-semibold text-zinc-800">
                Arjun • Ticket Brief
              </span>
            </div>
            {briefLoading && (
              <span className="text-[11px] text-zinc-500 inline-flex items-center gap-1">
                <Loader2 className="h-3 w-3 animate-spin" />
                Adapting brief...
              </span>
            )}
          </div>
          <p className="text-sm leading-relaxed text-zinc-800">
            {briefData?.data.brief ?? ticket.context}
          </p>
          {briefData?.data.whyRelevant && (
            <p className="text-xs text-indigo-700 font-medium">
              {briefData.data.whyRelevant}
            </p>
          )}
          {briefData?.meta && <HowAiDecided audit={briefData.meta} />}
        </div>

        {/* Editor Toolbar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 flex items-center gap-1.5">
              <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
              {isWritten ? "Your Written Response" : `${ticket.type.toUpperCase()} Workspace`}
            </span>
            {isWritten ? (
              <span className="text-xs text-zinc-500">
                {wordCount} words (aim for{" "}
                {ticket.hiddenTests.kind === "written" ||
                ticket.hiddenTests.kind === "design"
                  ? ticket.hiddenTests.minWords
                  : 45}
                +)
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setSimpleEditor((v) => !v)}
                className="text-xs font-medium text-indigo-700 hover:underline cursor-pointer"
              >
                {simpleEditor ? "Use Monaco Editor" : "Use Plain Text Editor"}
              </button>
            )}
          </div>

          {isWritten || simpleEditor ? (
            <textarea
              aria-label={isWritten ? "Written answer editor" : "Plain code editor"}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              rows={isWritten ? 8 : 11}
              placeholder={
                isWritten
                  ? "Write a clear, structured engineering response..."
                  : "Write your solution here..."
              }
              className="w-full rounded-xl border border-zinc-300 bg-white p-3.5 font-mono text-sm text-zinc-900"
            />
          ) : (
            <div className="overflow-hidden rounded-xl border border-zinc-300">
              <MonacoEditor
                height="260px"
                language={monacoLanguage(ticket.type)}
                value={code}
                onChange={(val) => setCode(val ?? "")}
                options={{
                  minimap: { enabled: false },
                  fontSize: 13,
                  lineNumbers: "on",
                  scrollBeyondLastLine: false,
                  wordWrap: "on",
                  automaticLayout: true,
                }}
              />
            </div>
          )}

          {ticket.rubric && ticket.rubric.length > 0 && (
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-xs text-zinc-700">
              <div className="font-semibold text-zinc-900 mb-1">Review Rubric:</div>
              <ul className="list-disc pl-4 space-y-0.5">
                {ticket.rubric.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Sandboxed Live HTML/CSS Preview */}
        {ticket.type === "html" && (
          <div className="space-y-1.5">
            <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Sandboxed Live Preview (no network)
            </div>
            <iframe
              ref={iframeRef}
              title="HTML/CSS Live Preview"
              sandbox="allow-scripts"
              srcDoc={previewSrcDoc}
              className="h-44 w-full rounded-xl border border-zinc-300 bg-white"
            />
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            disabled={runningTests || reviewLoading}
            onClick={() => void executeTests()}
          >
            {runningTests ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Play className="h-4 w-4" aria-hidden="true" />
            )}
            Run Tests
          </Button>

          <Button
            type="button"
            variant="outline"
            disabled={hintLoading || runningTests}
            onClick={() => void handleAskArjun()}
          >
            {hintLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <HelpCircle className="h-4 w-4" aria-hidden="true" />
            )}
            Ask Arjun {hintsUsed > 0 ? `(${hintsUsed})` : ""}
          </Button>

          <Button
            type="button"
            variant="default"
            disabled={reviewLoading || runningTests}
            onClick={() => void handleSubmitReview()}
            className="ml-auto"
          >
            {reviewLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <GitPullRequest className="h-4 w-4" aria-hidden="true" />
            )}
            Submit for Review
          </Button>
        </div>

        {aiError && (
          <div
            role="alert"
            className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
          >
            {aiError}
          </div>
        )}

        {/* Test Results Panel */}
        {testResult && (
          <Card className="border-zinc-200">
            <CardContent className="pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-zinc-900">
                  Test Results: {testResult.passed} / {testResult.total} passed
                </span>
                <Badge
                  variant={
                    testResult.total > 0 && testResult.passed === testResult.total
                      ? "emerald"
                      : "red"
                  }
                >
                  {testResult.total > 0 && testResult.passed === testResult.total
                    ? "All Passed"
                    : "Needs Fix"}
                </Badge>
              </div>

              {testResult.error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 font-mono">
                  {testResult.error}
                </div>
              )}

              <div className="space-y-1.5">
                {testResult.results.map((row, idx) => (
                  <div
                    key={`${row.name}_${idx}`}
                    className={
                      row.passed
                        ? "flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-950"
                        : "flex items-start gap-2 rounded-lg border border-red-200 bg-red-50/70 px-3 py-2 text-xs text-red-900"
                    }
                  >
                    {row.passed ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
                    ) : (
                      <XCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
                    )}
                    <div>
                      <div className="font-semibold">{row.name}</div>
                      {!row.passed && (
                        <div className="mt-0.5 text-red-700">{row.message}</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {testResult.stdout && (
                <div className="rounded-lg bg-zinc-900 p-3 text-xs font-mono text-zinc-100">
                  <div className="mb-1 flex items-center gap-1.5 text-zinc-400">
                    <Terminal className="h-3.5 w-3.5" />
                    Output
                  </div>
                  <pre className="whitespace-pre-wrap">{testResult.stdout}</pre>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Arjun Socratic Hint */}
        {hintData && (
          <Card className="border-amber-200 bg-amber-50/50">
            <CardContent className="pt-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <PersonaAvatar persona="arjun" size="sm" />
                  <span className="text-sm font-semibold text-zinc-950">
                    Arjun&apos;s Hint
                  </span>
                </div>
                <Badge variant="amber">{hintData.data.conceptTag}</Badge>
              </div>
              <p className="text-sm text-zinc-800">{hintData.data.hint}</p>
              <p className="text-xs font-medium text-amber-900">
                Think about: {hintData.data.guidingQuestion}
              </p>
              <HowAiDecided audit={hintData.meta} />
            </CardContent>
          </Card>
        )}

        {/* Arjun Pull Request Review */}
        {reviewData && (
          <Card
            className={
              reviewData.data.verdict === "approved"
                ? "border-emerald-300 bg-emerald-50/40"
                : "border-amber-300 bg-amber-50/40"
            }
          >
            <CardContent className="pt-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <PersonaAvatar persona="arjun" size="sm" />
                  <span className="text-sm font-semibold text-zinc-950">
                    PR Code Review
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      reviewData.data.verdict === "approved"
                        ? "emerald"
                        : "amber"
                    }
                    className="uppercase tracking-wide"
                  >
                    {reviewData.data.verdict === "approved"
                      ? "Approved"
                      : "Changes Requested"}
                  </Badge>
                  <Badge variant="indigo">
                    Score: {Math.round(reviewData.data.score * 100)}%
                  </Badge>
                </div>
              </div>

              <p className="text-sm text-zinc-800">{reviewData.data.summary}</p>

              {reviewData.data.goodThings.length > 0 && (
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-emerald-800">
                    What worked well
                  </div>
                  <ul className="list-disc pl-4 text-xs text-zinc-700 space-y-0.5">
                    {reviewData.data.goodThings.map((g, idx) => (
                      <li key={idx}>{g}</li>
                    ))}
                  </ul>
                </div>
              )}

              {reviewData.data.improvements.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-zinc-800">
                    Inline Review Comments
                  </div>
                  {reviewData.data.improvements.map((imp, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-800"
                    >
                      {imp.line !== undefined && (
                        <Badge variant="outline" className="mr-2">
                          Line {imp.line}
                        </Badge>
                      )}
                      {imp.comment}
                    </div>
                  ))}
                </div>
              )}

              {reviewData.data.conceptToRevise && (
                <div className="flex items-center gap-1.5 text-xs font-medium text-indigo-800">
                  <Sparkles className="h-3.5 w-3.5" />
                  Concept to revise: {reviewData.data.conceptToRevise}
                </div>
              )}

              <HowAiDecided audit={reviewData.meta} />
            </CardContent>
          </Card>
        )}
      </div>
    </aside>
  );
}
