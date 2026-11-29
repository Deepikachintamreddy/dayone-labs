import type {
  FitResult,
  Role,
  StudentProfile,
  Ticket,
  TicketEvidence,
} from "@/lib/types";
import { teamFit } from "./fit";

const FAST_RUNNER_TYPES = new Set(["sql", "javascript", "html"]);

export interface RotationTeamPlan {
  teamId: string;
  teamName: string;
  fitScore: number;
  roleIds: string[];
}

/**
 * Selects 2-3 teams for Rotation Week and puts a team with a fast SQL/JS/HTML
 * starter ticket first so the student's very first check runs instantaneously.
 */
export function selectRotationTeams(
  profile: StudentProfile | null,
  roles: Role[],
  tickets: Ticket[],
  focusTeamId?: string | null
): RotationTeamPlan[] {
  const fitMap = new Map<string, FitResult>();
  for (const r of roles) {
    const f = profile
      ? teamFit(profile, r)
      : {
          roleId: r.id,
          score: 50,
          interestScore: 25,
          skillScore: 15,
          educationScore: 10,
          reasons: [],
        };
    fitMap.set(r.id, f);
  }

  const byTeam = new Map<string, RotationTeamPlan>();
  const sortedRoles = [...roles].sort(
    (a, b) => (fitMap.get(b.id)?.score ?? 0) - (fitMap.get(a.id)?.score ?? 0)
  );

  for (const role of sortedRoles) {
    const score = fitMap.get(role.id)?.score ?? 50;
    const existing = byTeam.get(role.teamId);
    if (!existing) {
      byTeam.set(role.teamId, {
        teamId: role.teamId,
        teamName: role.teamName,
        fitScore: score,
        roleIds: [role.id],
      });
    } else {
      existing.roleIds.push(role.id);
      existing.fitScore = Math.max(existing.fitScore, score);
    }
  }

  let selected: RotationTeamPlan[] = [];
  if (focusTeamId && byTeam.has(focusTeamId)) {
    selected.push(byTeam.get(focusTeamId)!);
  } else if (profile && profile.goalRoleId !== "not_sure") {
    const goalRole = roles.find((r) => r.id === profile.goalRoleId);
    if (goalRole && byTeam.has(goalRole.teamId)) {
      selected.push(byTeam.get(goalRole.teamId)!);
    }
  }

  const targetTeamCount =
    profile && profile.goalRoleId !== "not_sure" ? 2 : 3;

  for (const team of byTeam.values()) {
    if (selected.length >= targetTeamCount) break;
    if (!selected.some((s) => s.teamId === team.teamId)) {
      selected.push(team);
    }
  }

  // Ensure the first team in Rotation has a fast SQL/JS/HTML ticket if any selected team does
  const hasFastTicket = (teamId: string) =>
    tickets.some(
      (t) =>
        t.teamId === teamId &&
        t.level <= 2 &&
        FAST_RUNNER_TYPES.has(t.type)
    );

  const firstFastIdx = selected.findIndex((s) => hasFastTicket(s.teamId));
  if (firstFastIdx > 0) {
    const [fastTeam] = selected.splice(firstFastIdx, 1);
    if (fastTeam) selected = [fastTeam, ...selected];
  }

  return selected;
}

/**
 * Picks the next adaptive ticket for a team in Rotation Week.
 * Always prefers a fast SQL/JS/HTML ticket on the student's first step.
 */
export function pickNextRotationTicket(
  teamId: string,
  teamTicketsDone: TicketEvidence[],
  allTickets: Ticket[],
  isFirstOverallStep: boolean
): Ticket | null {
  const doneIds = new Set(teamTicketsDone.map((e) => e.ticketId));
  const candidates = allTickets.filter(
    (t) => t.teamId === teamId && !doneIds.has(t.id)
  );
  if (candidates.length === 0) return null;

  let targetLevel = 1;
  const avoidSkills = new Set<string>();

  if (teamTicketsDone.length > 0) {
    const last = teamTicketsDone[teamTicketsDone.length - 1]!;
    if (last.score >= 0.7) {
      targetLevel = Math.min(3, last.level + 1);
    } else {
      targetLevel = last.level;
      for (const sid of last.skillIds) avoidSkills.add(sid);
    }
  }

  const scored = candidates.map((t) => {
    let rank = 0;
    // Prefer exact target level
    rank -= Math.abs(t.level - targetLevel) * 10;
    // On failure, prefer a different skill
    if (avoidSkills.size > 0 && !t.skillIds.some((s) => avoidSkills.has(s))) {
      rank += 5;
    }
    // Always prefer SQL/JS/HTML first when starting Rotation so execution is instant
    if (
      (isFirstOverallStep || teamTicketsDone.length === 0) &&
      FAST_RUNNER_TYPES.has(t.type)
    ) {
      rank += 20;
    }
    return { ticket: t, rank };
  });

  scored.sort((a, b) => b.rank - a.rank);
  return scored[0]?.ticket ?? null;
}

export interface RoleCompositeScore {
  roleId: string;
  compositeScore: number;
  ticketPerformance: number;
  enjoymentScore: number;
  fitScore: number;
}

/**
 * Final Career Match formula:
 * 40% ticket performance + 35% team enjoyment + 25% deterministic team fit.
 */
export function computeRotationScores(
  profile: StudentProfile,
  roles: Role[],
  ticketEvidence: Record<string, TicketEvidence>,
  rotationEnjoyment: Record<string, { rating: number; note?: string }>,
  allTickets: Ticket[]
): RoleCompositeScore[] {
  const evList = Object.values(ticketEvidence);

  return roles
    .map((role) => {
      const fit = teamFit(profile, role).score;
      const teamEvidence = evList.filter((ev) => {
        const t = allTickets.find((tk) => tk.id === ev.ticketId);
        return (
          t?.teamId === role.teamId ||
          ev.skillIds.some((sid) => role.skills.some((rs) => rs.skillId === sid))
        );
      });

      const avgPerf =
        teamEvidence.length > 0
          ? (teamEvidence.reduce((sum, e) => sum + e.score, 0) /
              teamEvidence.length) *
            100
          : fit * 0.6;

      const enjoyRating = rotationEnjoyment[role.teamId]?.rating;
      const enjoyPct =
        enjoyRating !== undefined ? (enjoyRating / 5) * 100 : 50;

      const compositeScore = Math.round(
        0.4 * avgPerf + 0.35 * enjoyPct + 0.25 * fit
      );

      return {
        roleId: role.id,
        compositeScore,
        ticketPerformance: Math.round(avgPerf),
        enjoymentScore: Math.round(enjoyPct),
        fitScore: fit,
      };
    })
    .sort((a, b) => b.compositeScore - a.compositeScore);
}
