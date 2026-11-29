import type {
  BadgeId,
  CareerLadderTier,
  XPEvent,
} from "@/lib/types";

export const XP_AMOUNTS = {
  ticket_passed: 20,
  first_try_bonus: 10,
  proof_check_passed: 15,
  attempt_effort: 5,
  demo_day: 40,
  hidden_strength: 30,
  project_approved: 100,
  comeback: 20,
  interview_good: 10,
} as const;

/**
 * Idempotently appends an XP event by unique event key. XP never decreases.
 */
export function appendXPEvent(
  existing: XPEvent[],
  newEvent: Omit<XPEvent, "id" | "createdAt">,
  nowIso: string = new Date().toISOString()
): XPEvent[] {
  if (existing.some((e) => e.key === newEvent.key)) {
    return existing;
  }
  const amount = Math.max(0, newEvent.amount);
  return [
    ...existing,
    {
      ...newEvent,
      amount,
      id: `xp_${existing.length + 1}_${newEvent.key}`,
      createdAt: nowIso,
    },
  ];
}

export function totalXP(events: XPEvent[]): number {
  return events.reduce((sum, ev) => sum + Math.max(0, ev.amount), 0);
}

/**
 * Computes the student's career ladder tier and display title from verified evidence.
 */
export function computeCareerLadder(
  readiness: number,
  passedTicketsCount: number,
  approvedProjectsCount: number,
  promotionInterviewPassed: boolean,
  roleTitle?: string
): { tier: CareerLadderTier; displayTitle: string } {
  const targetRole = roleTitle && roleTitle.trim() ? roleTitle : "Engineer";

  if (readiness >= 80 && promotionInterviewPassed) {
    return { tier: "Full", displayTitle: targetRole };
  }
  if (readiness >= 55 && approvedProjectsCount >= 1) {
    return { tier: "Associate", displayTitle: `Associate ${targetRole}` };
  }
  if (readiness >= 30 && passedTicketsCount >= 5) {
    return { tier: "Junior", displayTitle: `Junior ${targetRole}` };
  }
  return {
    tier: "Intern",
    displayTitle: roleTitle ? `${roleTitle} Intern` : "DayOne Intern",
  };
}

/**
 * Computes streak days allowing up to 2 free rest days per calendar month.
 * Exam mode pauses the streak without resetting it.
 */
export function computeStreak(
  activityDatesIso: string[],
  todayIso: string,
  examMode: boolean
): { currentStreak: number; restDaysUsedThisMonth: number } {
  const uniqueDays = Array.from(
    new Set(activityDatesIso.map((d) => d.slice(0, 10)))
  ).sort();

  if (uniqueDays.length === 0) {
    return { currentStreak: 0, restDaysUsedThisMonth: 0 };
  }

  const today = new Date(`${todayIso.slice(0, 10)}T00:00:00Z`);
  const daySet = new Set(uniqueDays);
  const currentMonthPrefix = todayIso.slice(0, 7);

  if (examMode) {
    return { currentStreak: uniqueDays.length, restDaysUsedThisMonth: 0 };
  }

  let streak = 0;
  let restUsedThisMonth = 0;
  let pendingRest = 0;
  const cursor = new Date(today);

  // If today has no activity yet, start checking from yesterday without burning a rest day
  const todayKey = cursor.toISOString().slice(0, 10);
  if (!daySet.has(todayKey)) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  for (let i = 0; i < 365; i++) {
    const key = cursor.toISOString().slice(0, 10);
    if (daySet.has(key)) {
      restUsedThisMonth += pendingRest;
      pendingRest = 0;
      streak++;
    } else if (
      key.startsWith(currentMonthPrefix) &&
      restUsedThisMonth + pendingRest < 2
    ) {
      pendingRest++;
    } else {
      break;
    }
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  return { currentStreak: streak, restDaysUsedThisMonth: restUsedThisMonth };
}

export function evaluateBadges(params: {
  passedTicketsCount: number;
  hasHiddenStrength: boolean;
  hasComeback: boolean;
  completedSprintsCount: number;
  readiness: number;
  tier: CareerLadderTier;
  interviewHighScoresCount: number;
}): BadgeId[] {
  const badges: BadgeId[] = [];
  if (params.passedTicketsCount >= 1) badges.push("first_pr");
  if (params.hasHiddenStrength) badges.push("hidden_strength");
  if (params.hasComeback) badges.push("comeback");
  if (params.completedSprintsCount >= 1) badges.push("sprint_finisher");
  if (params.readiness >= 50) badges.push("halfway_there");
  if (params.tier !== "Intern") badges.push("promotion");
  if (params.interviewHighScoresCount >= 3) badges.push("interview_ready");
  return badges;
}
