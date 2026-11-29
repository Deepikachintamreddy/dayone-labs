"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { MessageSquareHeart, Send } from "lucide-react";
import { ROLE_MAP, ROLES, SKILL_MAP } from "@/lib/data";
import { hireReadiness, skillLevels } from "@/lib/engine";
import { useDayOneStore } from "@/lib/store";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PersonaAvatar } from "@/components/ai/PersonaAvatar";
import { TypingIndicator } from "@/components/ai/TypingIndicator";
import { HowAiDecided } from "@/components/ai/HowAiDecided";
import type { AuditPayload } from "@/lib/types";

const SUGGESTED_PROMPTS = [
  "Am I ready for internships?",
  "I'm behind, what should I cut?",
  "Explain overfitting simply",
  "Which companies hire for my role in India?",
];

interface ChatTurn {
  id: string;
  sender: "student" | "riya";
  text: string;
  followUps?: string[];
  audit?: AuditPayload | null;
}

export default function AskRiyaPage() {
  const profile = useDayOneStore((s) => s.profile);
  const activeExampleId = useDayOneStore((s) => s.activeExampleId);
  const ticketEvidence = useDayOneStore((s) => s.ticketEvidence);
  const proofChecks = useDayOneStore((s) => s.proofChecks);
  const sprints = useDayOneStore((s) => s.sprints);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [turns, setTurns] = useState<ChatTurn[]>([]);

  const role =
    profile && profile.goalRoleId !== "not_sure" && ROLE_MAP[profile.goalRoleId]
      ? ROLE_MAP[profile.goalRoleId]!
      : ROLES[0]!;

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

  const readiness = hireReadiness(levels, role);
  const verifiedSkills = Object.values(levels)
    .filter((l) => l.verifiedLevel > 0)
    .map((l) => `${SKILL_MAP[l.skillId]?.name ?? l.skillId} L${l.verifiedLevel}`);

  const totalItems = sprints.reduce((s, sp) => s + sp.items.length, 0);
  const doneItems = sprints.reduce(
    (s, sp) => s + sp.items.filter((i) => i.status === "done").length,
    0
  );
  const sprintSummary =
    sprints.length > 0
      ? `${doneItems}/${totalItems} sprint items done across ${sprints.length} weeks`
      : "No sprint plan generated yet";

  if (!profile) {
    return (
      <Card>
        <CardContent className="py-10 text-center space-y-4">
          <h1 className="text-xl font-bold text-zinc-950">Ask Riya</h1>
          <p className="text-sm text-zinc-600">
            Join DayOne Labs first so Riya can answer with your verified skills
            and sprint progress.
          </p>
          <Link href="/join">
            <Button>Join DayOne Labs</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    setLoading(true);
    setError(null);
    setInput("");
    setTurns((prev) => [
      ...prev,
      { id: `u_${Date.now()}`, sender: "student", text: trimmed },
    ]);

    try {
      const res = await fetch("/api/riya/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          profile,
          readiness,
          verifiedSkills,
          sprintSummary,
          exampleId: activeExampleId,
        }),
      });
      const json = (await res.json()) as {
        data?: { reply: string; suggestedFollowUps: string[] };
        meta?: AuditPayload;
        error?: string;
        demoMode?: boolean;
      };
      if (!res.ok || json.demoMode || !json.data) {
        setError(json.error || "Riya couldn't reply right now. Please retry.");
        return;
      }

      setTurns((prev) => [
        ...prev,
        {
          id: `r_${Date.now()}`,
          sender: "riya",
          text: json.data!.reply,
          followUps: json.data!.suggestedFollowUps,
          audit: json.meta ?? null,
        },
      ]);
    } catch {
      setError("Network error reaching Riya. Please retry.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-4">
        <div>
          <Badge variant="amber" className="mb-2 gap-1">
            <MessageSquareHeart className="h-3.5 w-3.5" />
            Riya • Talent Partner
          </Badge>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
            Ask Riya
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Practical career guidance grounded in your {readiness}% verified
            readiness and {sprintSummary}.
          </p>
        </div>
      </div>

      {/* Suggested Prompts */}
      <div className="flex flex-wrap gap-2">
        {SUGGESTED_PROMPTS.map((prompt) => (
          <Button
            key={prompt}
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={() => void sendMessage(prompt)}
          >
            {prompt}
          </Button>
        ))}
      </div>

      {/* Conversation */}
      <div className="space-y-3">
        {turns.length === 0 && (
          <Card>
            <CardContent className="flex items-start gap-3 pt-5">
              <PersonaAvatar persona="riya" />
              <div className="text-sm text-zinc-700">
                <strong className="text-zinc-950">Riya:</strong> Hi{" "}
                {profile.name}! Ask me anything about your internship readiness,
                what to prioritize when behind, technical concepts, or Indian
                hiring paths for {role.title}.
              </div>
            </CardContent>
          </Card>
        )}

        {turns.map((turn) => (
          <Card key={turn.id}>
            <CardContent className="pt-4 space-y-2.5">
              <div className="flex items-start gap-3">
                {turn.sender === "riya" ? (
                  <PersonaAvatar persona="riya" size="sm" />
                ) : (
                  <div
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                    style={{ backgroundColor: profile.avatarColor }}
                  >
                    {profile.name.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="space-y-2 min-w-0 flex-1">
                  <div className="text-xs font-semibold text-zinc-900">
                    {turn.sender === "riya" ? "Riya" : profile.name}
                  </div>
                  <p className="text-sm leading-relaxed text-zinc-800">
                    {turn.text}
                  </p>
                  {turn.followUps && turn.followUps.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {turn.followUps.map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => void sendMessage(f)}
                          className="rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-medium text-indigo-700 hover:bg-indigo-50 cursor-pointer"
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              {turn.audit && <HowAiDecided audit={turn.audit} />}
            </CardContent>
          </Card>
        ))}

        {loading && <TypingIndicator persona="riya" />}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
        >
          {error}
        </div>
      )}

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage(input);
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask Riya about readiness, internships, projects, or concepts..."
          aria-label="Ask Riya a question"
          className="flex-1 rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-sm text-zinc-900"
        />
        <Button type="submit" disabled={loading || !input.trim()} className="gap-1.5">
          <Send className="h-4 w-4" />
          Ask
        </Button>
      </form>
    </div>
  );
}
