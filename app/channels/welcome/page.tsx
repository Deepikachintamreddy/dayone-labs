"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, RefreshCw } from "lucide-react";
import { useDayOneStore } from "@/lib/store";
import { hashInput, readClientAiCache, writeClientAiCache } from "@/lib/ai/cache";
import { PersonaAvatar, getPersonaMeta } from "@/components/ai/PersonaAvatar";
import { TypingIndicator } from "@/components/ai/TypingIndicator";
import { HowAiDecided } from "@/components/ai/HowAiDecided";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { AuditPayload, PersonaId } from "@/lib/types";

interface WelcomeMsg {
  persona: PersonaId;
  text: string;
}

interface WelcomeApiResponse {
  data: { messages: WelcomeMsg[] };
  meta: AuditPayload;
}

export default function WelcomeChannelPage() {
  const profile = useDayOneStore((s) => s.profile);
  const activeExampleId = useDayOneStore((s) => s.activeExampleId);

  const [messages, setMessages] = useState<WelcomeMsg[]>([]);
  const [visibleCount, setVisibleCount] = useState(0);
  const [audit, setAudit] = useState<AuditPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchWelcome = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    setError(null);
    setVisibleCount(0);

    const cacheKey = hashInput({
      task: "welcome",
      name: profile.name,
      branch: profile.branch,
      goal: profile.goalRoleId,
      interests: profile.interestTags,
      hours: profile.hoursPerWeek,
    });

    const cached = readClientAiCache<WelcomeApiResponse>(cacheKey);
    if (cached) {
      setMessages(cached.data.messages);
      setAudit(cached.meta);
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/persona/welcome", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile, exampleId: activeExampleId }),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const payload = (await res.json()) as WelcomeApiResponse;
      writeClientAiCache(cacheKey, payload);
      setMessages(payload.data.messages);
      setAudit(payload.meta);
    } catch {
      setError("Could not load team welcome messages. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [profile, activeExampleId]);

  useEffect(() => {
    void fetchWelcome();
  }, [fetchWelcome]);

  useEffect(() => {
    if (loading || messages.length === 0 || visibleCount >= messages.length) {
      return;
    }
    const timer = window.setTimeout(() => {
      setVisibleCount((c) => Math.min(messages.length, c + 1));
    }, 350);
    return () => window.clearTimeout(timer);
  }, [loading, messages, visibleCount]);

  if (!profile) {
    return (
      <Card>
        <CardContent className="py-10 text-center space-y-4">
          <h1 className="text-xl font-bold text-zinc-950">#welcome</h1>
          <p className="text-sm text-zinc-600 max-w-md mx-auto">
            Complete the 3-minute onboarding form first so Meera, Riya, and Arjun
            can welcome you to DayOne Labs.
          </p>
          <Link href="/join">
            <Button>Go to Onboarding</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const nextTypingPersona: PersonaId =
    messages[visibleCount]?.persona ?? "meera";

  const primaryHref =
    profile.goalRoleId === "not_sure" ? "/rotation" : "/review";
  const primaryLabel =
    profile.goalRoleId === "not_sure"
      ? "Start Rotation Week"
      : "View Performance Review";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
              #welcome
            </h1>
            <Badge variant="emerald">Day 1 Onboarding</Badge>
          </div>
          <p className="mt-1 text-sm text-zinc-600">
            Meet your DayOne Labs engineering manager, talent partner, and senior mentor.
          </p>
        </div>

        <Link href="/dashboard">
          <Button variant="outline" size="sm">
            Go to Dashboard
          </Button>
        </Link>
      </div>

      {error && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="flex items-center justify-between gap-4 py-4">
            <span className="text-sm text-red-700">{error}</span>
            <Button variant="outline" size="sm" onClick={() => void fetchWelcome()}>
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="space-y-4">
        {messages.slice(0, visibleCount).map((msg, idx) => {
          const meta = getPersonaMeta(msg.persona);
          return (
            <Card key={`${msg.persona}_${idx}`} className="transition-all">
              <CardContent className="flex items-start gap-3.5 pt-5">
                <PersonaAvatar persona={msg.persona} />
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-zinc-950">
                      {meta.name}
                    </span>
                    <span className="text-xs text-zinc-500">{meta.role}</span>
                  </div>
                  <p className="text-sm leading-relaxed text-zinc-700">
                    {msg.text}
                  </p>
                </div>
              </CardContent>
            </Card>
          );
        })}

        {(loading || (messages.length > 0 && visibleCount < messages.length)) && (
          <TypingIndicator persona={nextTypingPersona} />
        )}
      </div>

      {audit && visibleCount >= messages.length && (
        <>
          <HowAiDecided audit={audit} />

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-5">
            <div>
              <div className="text-sm font-semibold text-indigo-950">
                Your DayOne Labs workspace is ready
              </div>
              <p className="text-xs text-indigo-800 mt-0.5">
                {profile.goalRoleId === "not_sure"
                  ? "Next step: try real tickets in Rotation Week to discover your top career fit."
                  : "Next step: run your Performance Review to see verified skills vs gaps."}
              </p>
            </div>
            <Link href={primaryHref}>
              <Button className="gap-2">
                {primaryLabel}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
