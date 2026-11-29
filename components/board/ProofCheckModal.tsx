"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Sparkles, X, XCircle } from "lucide-react";
import { SKILL_MAP } from "@/lib/data";
import { useDayOneStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { HowAiDecided } from "@/components/ai/HowAiDecided";
import { PersonaAvatar } from "@/components/ai/PersonaAvatar";
import type { AuditPayload } from "@/lib/types";

interface ProofQuestion {
  id: string;
  kind: "conceptual" | "applied";
  prompt: string;
}

interface ProofGradeResponse {
  data: {
    results: Array<{ id: string; score: number; feedback: string }>;
    averageScore: number;
    passed: boolean;
  };
  meta: AuditPayload;
}

export function ProofCheckModal({
  skillId,
  currentLevel,
  sprintNumber,
  itemId,
  onClose,
}: {
  skillId: string;
  currentLevel: number;
  sprintNumber: number;
  itemId: string;
  onClose: () => void;
}) {
  const skill = SKILL_MAP[skillId];
  const profile = useDayOneStore((s) => s.profile);
  const activeExampleId = useDayOneStore((s) => s.activeExampleId);
  const recordProofCheck = useDayOneStore((s) => s.recordProofCheck);
  const updateSprintItemStatus = useDayOneStore(
    (s) => s.updateSprintItemStatus
  );
  const addRevisionItemToNextSprint = useDayOneStore(
    (s) => s.addRevisionItemToNextSprint
  );

  const [questions, setQuestions] = useState<ProofQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loadingQuestions, setLoadingQuestions] = useState(true);
  const [grading, setGrading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [gradeResult, setGradeResult] = useState<ProofGradeResponse | null>(
    null
  );
  const [genAudit, setGenAudit] = useState<AuditPayload | null>(null);

  const targetLevel = Math.min(5, currentLevel + 1);

  useEffect(() => {
    let active = true;
    setLoadingQuestions(true);
    setError(null);
    fetch("/api/review/check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "generate",
        skillId,
        targetLevel,
        profile,
        exampleId: activeExampleId,
      }),
    })
      .then((res) => res.json())
      .then(
        (json: {
          data?: { questions: ProofQuestion[] };
          meta?: AuditPayload;
          error?: string;
          demoMode?: boolean;
        }) => {
          if (!active) return;
          if (json.demoMode || !json.data) {
            setError(json.error || "Unable to load verification questions.");
          } else {
            setQuestions(json.data.questions);
            setGenAudit(json.meta ?? null);
          }
        }
      )
      .catch(() => {
        if (active) setError("Network error loading proof check.");
      })
      .finally(() => {
        if (active) setLoadingQuestions(false);
      });
    return () => {
      active = false;
    };
  }, [skillId, targetLevel, profile, activeExampleId]);

  const handleSubmit = async () => {
    if (questions.length !== 2) return;
    setGrading(true);
    setError(null);
    try {
      const res = await fetch("/api/review/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "grade",
          skillId,
          targetLevel,
          answers: questions.map((q) => ({
            id: q.id,
            prompt: q.prompt,
            answer: answers[q.id] ?? "",
          })),
          profile,
          exampleId: activeExampleId,
        }),
      });
      const json = (await res.json()) as Partial<ProofGradeResponse> & {
        error?: string;
        demoMode?: boolean;
      };
      if (!res.ok || json.demoMode || !json.data) {
        setError(json.error || "Unable to grade proof check right now.");
        return;
      }

      const valid = json as ProofGradeResponse;
      setGradeResult(valid);

      recordProofCheck({
        skillId,
        levelAchieved: valid.data.passed ? targetLevel : currentLevel,
        averageScore: valid.data.averageScore,
        passed: valid.data.passed,
        checkedAt: new Date().toISOString(),
      });

      if (valid.data.passed) {
        updateSprintItemStatus(sprintNumber, itemId, "done");
      } else {
        updateSprintItemStatus(sprintNumber, itemId, "in_review");
        addRevisionItemToNextSprint(skillId, skill?.name ?? skillId);
      }
    } catch {
      setError("Network error grading your answers. Please retry.");
    } finally {
      setGrading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Proof check for ${skill?.name ?? skillId}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <Badge variant="indigo" className="mb-1.5">
              Skill Proof Check • Pass at 6+/10
            </Badge>
            <h2 className="text-lg font-bold text-zinc-950">
              Verify {skill?.name ?? skillId} (Level {targetLevel})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close proof check"
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {loadingQuestions && (
          <div className="flex items-center gap-2 text-sm text-zinc-600 py-6">
            <Loader2 className="h-4 w-4 animate-spin text-indigo-700" />
            Arjun is preparing 2 verification questions...
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            {error}
          </div>
        )}

        {!loadingQuestions && questions.length === 2 && !gradeResult && (
          <div className="space-y-4">
            {questions.map((q, idx) => (
              <div key={q.id} className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <Badge variant="outline">
                    Q{idx + 1} • {q.kind}
                  </Badge>
                </div>
                <label
                  htmlFor={`proof_${q.id}`}
                  className="block text-sm font-medium text-zinc-900"
                >
                  {q.prompt}
                </label>
                <textarea
                  id={`proof_${q.id}`}
                  rows={3}
                  value={answers[q.id] ?? ""}
                  onChange={(e) =>
                    setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                  }
                  placeholder="Write your concise explanation..."
                  className="w-full rounded-xl border border-zinc-300 bg-white p-3 text-sm text-zinc-900"
                />
              </div>
            ))}

            <HowAiDecided audit={genAudit} />

            <div className="flex justify-end gap-2.5 pt-2">
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button
                disabled={
                  grading ||
                  questions.some((q) => !(answers[q.id] ?? "").trim())
                }
                onClick={() => void handleSubmit()}
              >
                {grading && <Loader2 className="h-4 w-4 animate-spin" />}
                Submit Answers
              </Button>
            </div>
          </div>
        )}

        {gradeResult && (
          <div className="space-y-4">
            <div
              className={
                gradeResult.data.passed
                  ? "rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex items-center justify-between"
                  : "rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-center justify-between"
              }
            >
              <div className="flex items-center gap-2.5">
                {gradeResult.data.passed ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                ) : (
                  <XCircle className="h-5 w-5 text-amber-600" />
                )}
                <div>
                  <div className="text-sm font-bold text-zinc-950">
                    {gradeResult.data.passed
                      ? `Verified! ${skill?.name} raised to Level ${targetLevel} (+15 XP)`
                      : "Keep practicing — +5 XP for trying, revision added to next sprint"}
                  </div>
                  <div className="text-xs text-zinc-700">
                    Average score: {gradeResult.data.averageScore}/10
                  </div>
                </div>
              </div>
              <Badge variant={gradeResult.data.passed ? "emerald" : "amber"}>
                {gradeResult.data.passed ? "Passed" : "Needs Revision"}
              </Badge>
            </div>

            <div className="space-y-2">
              {gradeResult.data.results.map((r, idx) => (
                <div
                  key={r.id}
                  className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between font-semibold text-zinc-900">
                    <span className="inline-flex items-center gap-1.5">
                      <PersonaAvatar persona="arjun" size="sm" />
                      Question {idx + 1} Feedback
                    </span>
                    <Badge variant="indigo">{r.score}/10</Badge>
                  </div>
                  <p className="text-zinc-700">{r.feedback}</p>
                </div>
              ))}
            </div>

            <HowAiDecided audit={gradeResult.meta} />

            <div className="flex justify-end">
              <Button onClick={onClose} className="gap-1.5">
                <Sparkles className="h-4 w-4" />
                Back to Sprint Board
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
