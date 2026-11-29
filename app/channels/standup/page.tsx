"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Code2,
  Loader2,
  Send,
  Sparkles,
} from "lucide-react";
import { ROLE_MAP, ROLES } from "@/lib/data";
import { useDayOneStore } from "@/lib/store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PersonaAvatar } from "@/components/ai/PersonaAvatar";
import { HowAiDecided } from "@/components/ai/HowAiDecided";
import type { AuditPayload, Sprint } from "@/lib/types";

interface SprintDiff {
  added: Array<{ title: string; reason: string }>;
  removed: Array<{ title: string; reason: string }>;
  moved: Array<{ title: string; reason: string }>;
}

export default function StandupChannelPage() {
  const profile = useDayOneStore((s) => s.profile);
  const activeExampleId = useDayOneStore((s) => s.activeExampleId);
  const sprints = useDayOneStore((s) => s.sprints);
  const currentSprintNumber = useDayOneStore((s) => s.currentSprintNumber);
  const ticketEvidence = useDayOneStore((s) => s.ticketEvidence);
  const proofChecks = useDayOneStore((s) => s.proofChecks);
  const messages = useDayOneStore((s) => s.messages);
  const pendingReplan = useDayOneStore((s) => s.pendingReplan);

  const addMessage = useDayOneStore((s) => s.addMessage);
  const setLastStandupDate = useDayOneStore((s) => s.setLastStandupDate);
  const setPendingReplan = useDayOneStore((s) => s.setPendingReplan);
  const acceptPendingReplan = useDayOneStore((s) => s.acceptPendingReplan);
  const setOpenTicketId = useDayOneStore((s) => s.setOpenTicketId);
  const updateProfile = useDayOneStore((s) => s.updateProfile);

  const [yesterday, setYesterday] = useState("");
  const [today, setToday] = useState("");
  const [blockers, setBlockers] = useState("");
  const [hoursThisWeek, setHoursThisWeek] = useState<number>(
    profile?.hoursPerWeek ?? 8
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [standupAudit, setStandupAudit] = useState<AuditPayload | null>(null);
  const [replanDiff, setReplanDiff] = useState<SprintDiff | null>(null);
  const [blockedTicketId, setBlockedTicketId] = useState<string | null>(null);

  if (!profile) {
    return (
      <Card>
        <CardContent className="py-10 text-center space-y-4">
          <h1 className="text-xl font-bold text-zinc-950">#standup</h1>
          <p className="text-sm text-zinc-600 max-w-md mx-auto">
            Join DayOne Labs first so Meera can run daily standups and adjust
            your sprint automatically.
          </p>
          <Link href="/join">
            <Button>Join DayOne Labs</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const standupFeed = messages.filter((m) => m.channel === "standup");
  const activeSprint =
    sprints.find((s) => s.sprint === currentSprintNumber) ?? sprints[0];
  const activeTicketIds = activeSprint
    ? activeSprint.items
        .filter((it) => it.kind === "ticket" && it.status !== "done")
        .map((it) => it.refId)
    : [];
  const itemsBehind = activeSprint
    ? activeSprint.items.filter((it) => it.status === "todo").length
    : 0;

  const targetRoleId =
    profile.goalRoleId !== "not_sure" && ROLE_MAP[profile.goalRoleId]
      ? profile.goalRoleId
      : ROLES[0]!.id;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const standupRes = await fetch("/api/standup/respond", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile,
          yesterday: yesterday || "Reviewed sprint plan",
          today: today || "Continue current ticket",
          blockers: blockers || "None",
          hoursThisWeek,
          itemsBehind,
          activeTicketIds,
          exampleId: activeExampleId,
        }),
      });

      const standupJson = (await standupRes.json()) as {
        data?: {
          reply: string;
          action: "none" | "hint" | "replan" | "celebrate";
          replanReason: string | null;
          arjunHint: string | null;
        };
        blockedTicketId?: string | null;
        meta?: AuditPayload;
        error?: string;
        demoMode?: boolean;
      };

      if (!standupRes.ok || standupJson.demoMode || !standupJson.data) {
        setError(
          standupJson.error || "Unable to post standup right now. Please retry."
        );
        return;
      }

      setStandupAudit(standupJson.meta ?? null);
      setBlockedTicketId(standupJson.blockedTicketId ?? null);
      setLastStandupDate(new Date().toISOString());

      addMessage({
        channel: "standup",
        sender: "student",
        senderName: profile.name,
        text: `Yesterday: ${yesterday || "—"} | Today: ${today || "—"} | Blockers: ${blockers || "None"} | Hours: ${hoursThisWeek}h`,
      });

      addMessage({
        channel: "standup",
        sender: "meera",
        senderName: "Meera",
        text: standupJson.data.reply,
      });

      if (standupJson.data.arjunHint) {
        addMessage({
          channel: "standup",
          sender: "arjun",
          senderName: "Arjun",
          text: standupJson.data.arjunHint,
        });
      }

      if (standupJson.data.action === "replan") {
        const replanRes = await fetch("/api/sprint/replan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            profile,
            roleId: targetRoleId,
            reason:
              standupJson.data.replanReason ??
              `Weekly availability adjusted to ${hoursThisWeek}h`,
            newHoursPerWeek: hoursThisWeek,
            currentSprintNumber,
            currentSprints: sprints,
            ticketEvidence,
            proofChecks,
            exampleId: activeExampleId,
          }),
        });
        const replanJson = (await replanRes.json()) as {
          data?: {
            sprints: Sprint[];
            changelog: Array<{ change: string; reason: string }>;
            diff: SprintDiff;
          };
          demoMode?: boolean;
          error?: string;
        };
        if (replanRes.ok && !replanJson.demoMode && replanJson.data) {
          setReplanDiff(replanJson.data.diff);
          setPendingReplan({
            sprints: replanJson.data.sprints,
            changelog: replanJson.data.changelog,
            reason:
              standupJson.data.replanReason ??
              `Adjusted to ${hoursThisWeek}h/week`,
          });
        }
      }
    } catch {
      setError("Network error submitting standup. Please retry.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAcceptReplan = () => {
    updateProfile({ hoursPerWeek: hoursThisWeek });
    acceptPendingReplan();
    setReplanDiff(null);
    addMessage({
      channel: "standup",
      sender: "meera",
      senderName: "Meera",
      text: `Updated sprint plan accepted! Your board is now tuned to ${hoursThisWeek}h/week.`,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
              #standup
            </h1>
            <Badge variant="indigo">Daily Check-In</Badge>
          </div>
          <p className="mt-1 text-sm text-zinc-600">
            Share progress or exam-week changes with Meera. Stuck on a ticket?
            Arjun drops a Socratic hint right in the thread.
          </p>
        </div>

        <Link href="/board">
          <Button variant="outline" size="sm">
            Open Sprint Board
          </Button>
        </Link>
      </div>

      {/* Meera's Prompt + Form */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2.5">
            <PersonaAvatar persona="meera" size="sm" />
            <CardTitle className="text-base">
              Meera: Quick daily standup check-in
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="su-yesterday" className="text-xs font-semibold text-zinc-800">
                  Yesterday
                </label>
                <input
                  id="su-yesterday"
                  type="text"
                  value={yesterday}
                  onChange={(e) => setYesterday(e.target.value)}
                  placeholder="What did you complete?"
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="su-today" className="text-xs font-semibold text-zinc-800">
                  Today
                </label>
                <input
                  id="su-today"
                  type="text"
                  value={today}
                  onChange={(e) => setToday(e.target.value)}
                  placeholder="What will you tackle today?"
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="su-blockers" className="text-xs font-semibold text-zinc-800">
                  Blockers / Schedule notes
                </label>
                <input
                  id="su-blockers"
                  type="text"
                  value={blockers}
                  onChange={(e) => setBlockers(e.target.value)}
                  placeholder="e.g., exams this week, stuck on the SQL join ticket"
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="su-hours" className="text-xs font-semibold text-zinc-800">
                  Hours available this week
                </label>
                <input
                  id="su-hours"
                  type="number"
                  min={2}
                  max={40}
                  value={hoursThisWeek}
                  onChange={(e) => setHoursThisWeek(Number(e.target.value))}
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
                />
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
              >
                {error}
              </div>
            )}

            <div className="flex justify-end">
              <Button type="submit" disabled={submitting} className="gap-2">
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" aria-hidden="true" />
                )}
                Post Standup
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Sprint Diff Card (Meera updated your sprint) */}
      {pendingReplan && (
        <Card className="border-indigo-300 bg-indigo-50/40">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <PersonaAvatar persona="meera" size="sm" />
                <div>
                  <CardTitle className="text-base">
                    I&apos;ve updated your sprint (Sprint Diff)
                  </CardTitle>
                  <p className="text-xs text-zinc-600">{pendingReplan.reason}</p>
                </div>
              </div>
              <Badge variant="indigo">Preview</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {replanDiff && (
              <div className="space-y-2 text-xs">
                {replanDiff.added.map((a, idx) => (
                  <div
                    key={`add_${idx}`}
                    className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-950"
                  >
                    <strong className="text-emerald-800">+ Added:</strong> {a.title} —{" "}
                    <span className="text-emerald-800">{a.reason}</span>
                  </div>
                ))}
                {replanDiff.moved.map((m, idx) => (
                  <div
                    key={`mov_${idx}`}
                    className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-amber-950"
                  >
                    <strong className="text-amber-800">~ Moved:</strong> {m.title} —{" "}
                    <span className="text-amber-800">{m.reason}</span>
                  </div>
                ))}
                {replanDiff.removed.map((r, idx) => (
                  <div
                    key={`rem_${idx}`}
                    className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-red-900"
                  >
                    <strong className="text-red-700">- Deferred:</strong> {r.title} —{" "}
                    <span className="text-red-700">{r.reason}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-2.5 pt-1">
              <Button onClick={handleAcceptReplan} className="gap-1.5">
                <CheckCircle2 className="h-4 w-4" />
                Accept Updated Sprint
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setPendingReplan(null);
                  setReplanDiff(null);
                }}
              >
                Keep Current Plan
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Standup Thread */}
      {standupFeed.length > 0 && (
        <div className="space-y-3">
          {standupFeed.map((msg) => (
            <Card key={msg.id}>
              <CardContent className="flex items-start justify-between gap-3 pt-4">
                <div className="flex items-start gap-3">
                  {msg.sender === "student" ? (
                    <div
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                      style={{ backgroundColor: profile.avatarColor }}
                    >
                      {profile.name.slice(0, 2).toUpperCase()}
                    </div>
                  ) : (
                    <PersonaAvatar
                      persona={
                        msg.sender === "arjun" || msg.sender === "riya"
                          ? msg.sender
                          : "meera"
                      }
                      size="sm"
                    />
                  )}
                  <div className="space-y-1">
                    <div className="text-xs font-semibold text-zinc-900">
                      {msg.senderName}
                    </div>
                    <p className="text-sm text-zinc-700">{msg.text}</p>
                  </div>
                </div>

                {msg.sender === "arjun" && blockedTicketId && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setOpenTicketId(blockedTicketId)}
                    className="shrink-0 gap-1"
                  >
                    <Code2 className="h-3.5 w-3.5" />
                    Open {blockedTicketId}
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
          <HowAiDecided audit={standupAudit} />
        </div>
      )}

      {standupFeed.length === 0 && (
        <Card className="border-dashed">
          <CardContent className="py-6 text-center text-xs text-zinc-500 flex flex-col items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-600" />
            <span>
              Post your first check-in above. Try mentioning an exam week or a
              ticket blocker to see Meera replan and Arjun assist!
            </span>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1 text-indigo-700 font-medium hover:underline"
            >
              View Dashboard <ArrowRight className="h-3 w-3" />
            </Link>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
