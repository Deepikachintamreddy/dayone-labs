"use client";

import { useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { Award, CheckCircle2, X } from "lucide-react";
import { ROLE_MAP, ROLES, SKILL_MAP } from "@/lib/data";
import {
  computeCareerLadder,
  hireReadiness,
  skillLevels,
} from "@/lib/engine";
import { useDayOneStore } from "@/lib/store";
import { playSuccessChime } from "@/lib/sound";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PersonaAvatar } from "@/components/ai/PersonaAvatar";

export function PromotionWatcher() {
  const profile = useDayOneStore((s) => s.profile);
  const ticketEvidence = useDayOneStore((s) => s.ticketEvidence);
  const proofChecks = useDayOneStore((s) => s.proofChecks);
  const projects = useDayOneStore((s) => s.projects);
  const promotionInterviewPassed = useDayOneStore(
    (s) => s.promotionInterviewPassed
  );
  const soundEnabled = useDayOneStore((s) => s.soundEnabled);

  const role =
    profile && profile.goalRoleId !== "not_sure" && ROLE_MAP[profile.goalRoleId]
      ? ROLE_MAP[profile.goalRoleId]!
      : ROLES[0]!;

  const levels = skillLevels(
    Object.values(ticketEvidence),
    profile?.selfRatings ?? {},
    Object.keys(SKILL_MAP),
    proofChecks
  );
  const readiness = hireReadiness(levels, role);
  const passedCount = Object.values(ticketEvidence).filter(
    (e) => e.score >= 0.7
  ).length;
  const approvedProjects = projects.filter((p) => p.status === "approved").length;
  const ladder = computeCareerLadder(
    readiness,
    passedCount,
    approvedProjects,
    promotionInterviewPassed,
    role.title
  );

  const prevTierRef = useRef<string | null>(null);
  const [celebration, setCelebration] = useState<{
    title: string;
    readiness: number;
  } | null>(null);

  useEffect(() => {
    if (!profile) {
      prevTierRef.current = null;
      return;
    }
    if (prevTierRef.current === null) {
      prevTierRef.current = ladder.tier;
      return;
    }
    const order = ["Intern", "Junior", "Associate", "Full"];
    if (order.indexOf(ladder.tier) > order.indexOf(prevTierRef.current)) {
      prevTierRef.current = ladder.tier;
      setCelebration({ title: ladder.displayTitle, readiness });
      playSuccessChime(soundEnabled);
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        void confetti({ particleCount: 90, spread: 80, origin: { y: 0.55 } });
      }
    }
  }, [profile, ladder.tier, ladder.displayTitle, readiness, soundEnabled]);

  if (!celebration) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Promotion celebration"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-indigo-200 bg-white p-7 text-center shadow-2xl space-y-4">
        <button
          type="button"
          onClick={() => setCelebration(null)}
          aria-label="Close promotion modal"
          className="absolute right-4 top-4 rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-indigo-100 text-indigo-700">
          <Award className="h-8 w-8" />
        </div>

        <Badge variant="emerald" className="gap-1">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Promotion Earned
        </Badge>

        <h2 className="text-2xl font-bold text-zinc-950">
          Welcome, {celebration.title}!
        </h2>

        <p className="text-sm text-zinc-600">
          Your verified Hire Readiness reached{" "}
          <strong className="text-indigo-700">{celebration.readiness}%</strong>.
        </p>

        <div className="flex items-start gap-3 rounded-xl bg-zinc-50 p-3.5 text-left text-xs text-zinc-700">
          <PersonaAvatar persona="meera" size="sm" />
          <div>
            <strong>Meera:</strong> &ldquo;You earned this promotion through real
            passing tests and shipped deliverables—not guesswork. Keep going!&rdquo;
          </div>
        </div>

        <Button className="w-full" onClick={() => setCelebration(null)}>
          Continue Building
        </Button>
      </div>
    </div>
  );
}
