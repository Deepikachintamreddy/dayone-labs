import { describe, expect, it } from "vitest";
import { EXAMPLES, ROLE_MAP, ROLES, SKILL_MAP, SKILLS, TICKETS } from "@/lib/data";
import {
  appendXPEvent,
  computeCareerLadder,
  computeRotationScores,
  computeStreak,
  gaps,
  gradeTicket,
  groupPhases,
  hireReadiness,
  nextBestAction,
  pickNextRotationTicket,
  planSprints,
  selectRotationTeams,
  skillLevels,
  teamFit,
  totalXP,
  XP_AMOUNTS,
} from "@/lib/engine";
import type { Sprint, StudentProfile, TicketEvidence } from "@/lib/types";

function makeProfile(exampleId: "example_1" | "example_2" | "example_3"): StudentProfile {
  const ex = EXAMPLES.find((e) => e.id === exampleId)!;
  return {
    ...ex.profile,
    id: `test_${exampleId}`,
    createdAt: "2026-11-29T00:00:00.000Z",
  };
}

describe("DayOne Deterministic Engine", () => {
  it("teamFit ranks AI/ML Engineer and Data Scientist at top for Example 1", () => {
    const p1 = makeProfile("example_1");
    const ranked = ROLES.map((r) => teamFit(p1, r)).sort((a, b) => b.score - a.score);
    const topIds = ranked.slice(0, 3).map((r) => r.roleId);
    expect(topIds).toContain("ai_ml_engineer");
    expect(topIds).toContain("data_scientist");
    expect(ranked[0]!.score).toBeGreaterThanOrEqual(60);
    expect(ranked[0]!.reasons.length).toBeGreaterThan(0);
  });

  it("gradeTicket deducts 0.1 per hint with a 0.5 floor when all tests pass", () => {
    expect(gradeTicket({ passed: 4, total: 4 }, 0)).toBe(1);
    expect(gradeTicket({ passed: 4, total: 4 }, 2)).toBe(0.8);
    expect(gradeTicket({ passed: 4, total: 4 }, 8)).toBe(0.5);
    expect(gradeTicket({ passed: 2, total: 4 }, 1)).toBe(0.4);
    expect(gradeTicket({ passed: 0, total: 4 }, 2)).toBe(0);
  });

  it("skillLevels separates verified evidence from unverified self ratings", () => {
    const evidence: TicketEvidence[] = [
      {
        ticketId: "DL-101",
        skillIds: ["python"],
        level: 2,
        passedTests: 4,
        totalTests: 4,
        hintsUsed: 0,
        score: 1.0,
        attempts: 1,
        lastAttemptAt: "2026-11-29T00:00:00.000Z",
      },
      {
        ticketId: "DL-108",
        skillIds: ["sql"],
        level: 1,
        passedTests: 0,
        totalTests: 1,
        hintsUsed: 0,
        score: 0.4,
        attempts: 1,
        lastAttemptAt: "2026-11-29T00:00:00.000Z",
      },
    ];
    const levels = skillLevels(
      evidence,
      { python: 1, sql: 3, react: 2 },
      SKILLS.map((s) => s.id)
    );
    expect(levels.python?.verifiedLevel).toBe(2);
    expect(levels.python?.unverified).toBe(false);
    // Score < 0.7 does not verify SQL
    expect(levels.sql?.verifiedLevel).toBe(0);
    expect(levels.sql?.unverified).toBe(true);
    expect(levels.react?.effectiveLevel).toBe(2);
    expect(levels.react?.unverified).toBe(true);
  });

  it("hireReadiness only counts verified skills and increases with passed tickets", () => {
    const role = ROLE_MAP.full_stack_developer!;
    const p2 = makeProfile("example_2");
    const emptyLevels = skillLevels([], p2.selfRatings, SKILLS.map((s) => s.id));
    expect(hireReadiness(emptyLevels, role)).toBe(0);

    const withProof = skillLevels(
      [
        {
          ticketId: "DL-113",
          skillIds: ["html", "css", "javascript"],
          level: 3,
          passedTests: 4,
          totalTests: 4,
          hintsUsed: 0,
          score: 1,
          attempts: 1,
          lastAttemptAt: "2026-11-29T00:00:00.000Z",
        },
      ],
      p2.selfRatings,
      SKILLS.map((s) => s.id)
    );
    expect(hireReadiness(withProof, role)).toBeGreaterThan(25);
  });

  it("gaps identifies Example 2 existing frontend skills vs missing backend/React skills", () => {
    const p2 = makeProfile("example_2");
    const role = ROLE_MAP.full_stack_developer!;
    const levels = skillLevels([], p2.selfRatings, SKILLS.map((s) => s.id));
    const roleGaps = gaps(levels, role, SKILL_MAP);

    const developingOrStrength = roleGaps
      .filter((g) => g.gap <= 1)
      .map((g) => g.skillId);
    const missing = roleGaps
      .filter((g) => g.classification === "missing")
      .map((g) => g.skillId);

    expect(developingOrStrength).toEqual(
      expect.arrayContaining(["html", "css", "javascript"])
    );
    expect(missing).toEqual(
      expect.arrayContaining(["react", "backend_development", "rest_apis", "databases", "git"])
    );
  });

  it("planSprints + groupPhases produces feasible 12-week 4-phase plan for Example 3 within 10h/week", () => {
    const p3 = makeProfile("example_3");
    const role = ROLE_MAP.ai_ml_engineer!;
    const levels = skillLevels([], p3.selfRatings, SKILLS.map((s) => s.id));
    const roleGaps = gaps(levels, role, SKILL_MAP);
    const plan = planSprints(roleGaps, p3.hoursPerWeek, p3.targetWeeks, SKILL_MAP);

    expect(plan.feasible).toBe(true);
    expect(plan.sprints).toHaveLength(12);
    for (const sp of plan.sprints) {
      expect(sp.totalHoursBudget).toBeLessThanOrEqual(10);
    }

    const hydratedSprints: Sprint[] = plan.sprints.map((sk) => ({
      sprint: sk.sprint,
      startDate: "2026-12-01",
      endDate: "2026-12-07",
      goal: `Sprint ${sk.sprint}`,
      focusSkillIds: sk.focusSkillIds,
      items:
        sk.focusSkillIds.length === 0
          ? [
              {
                id: `p_${sk.sprint}`,
                kind: "project",
                refId: "proj_ai_1",
                title: "Capstone Project",
                hours: sk.projectHoursBudget,
                doneWhen: "Submitted",
                status: "todo",
              },
            ]
          : [],
      demoDay: { title: "Demo", completed: false },
    }));

    const phases = groupPhases(hydratedSprints, SKILL_MAP);
    expect(phases.map((p) => p.learningFocus)).toEqual([
      "Python and Mathematics",
      "Data Analysis",
      "Machine Learning",
      "Practical Application",
    ]);
  });

  it("planSprints flags infeasible schedules and computes deferred skills + suggestions", () => {
    const p3 = makeProfile("example_3");
    const role = ROLE_MAP.ai_ml_engineer!;
    const levels = skillLevels([], p3.selfRatings, SKILLS.map((s) => s.id));
    const roleGaps = gaps(levels, role, SKILL_MAP);
    const tightPlan = planSprints(roleGaps, 4, 6, SKILL_MAP);

    expect(tightPlan.feasible).toBe(false);
    expect(tightPlan.deferredSkills.length).toBeGreaterThan(0);
    expect(tightPlan.suggestedWeeks).toBeGreaterThan(6);
    expect(tightPlan.suggestedHoursPerWeek).toBeGreaterThan(4);
  });

  it("rewards XP is idempotent and career ladder advances cleanly", () => {
    let xp = appendXPEvent([], {
      key: "ticket_passed_DL-101",
      type: "ticket_passed",
      amount: XP_AMOUNTS.ticket_passed,
      label: "Passed DL-101",
    });
    xp = appendXPEvent(xp, {
      key: "ticket_passed_DL-101",
      type: "ticket_passed",
      amount: XP_AMOUNTS.ticket_passed,
      label: "Duplicate",
    });
    expect(totalXP(xp)).toBe(20);

    expect(computeCareerLadder(25, 6, 0, false, "Data Scientist").tier).toBe("Intern");
    expect(computeCareerLadder(35, 5, 0, false, "Data Scientist").tier).toBe("Junior");
    expect(computeCareerLadder(60, 8, 1, false, "Data Scientist").tier).toBe("Associate");
    expect(computeCareerLadder(82, 10, 1, true, "Data Scientist").displayTitle).toBe(
      "Data Scientist"
    );
  });

  it("computeStreak allows 2 monthly rest days and pauses in Exam Mode", () => {
    const dates = ["2026-11-29", "2026-11-27", "2026-11-26"];
    const s = computeStreak(dates, "2026-11-29", false);
    expect(s.currentStreak).toBe(3);
    expect(s.restDaysUsedThisMonth).toBe(1);

    const paused = computeStreak(["2026-11-10"], "2026-11-29", true);
    expect(paused.currentStreak).toBe(1);
  });

  it("nextBestAction prioritizes proof check, then unfinished sprint item, then standup", () => {
    const p3 = makeProfile("example_3");
    const action = nextBestAction({
      profile: p3,
      hasRotationResult: true,
      hasPerformanceReview: true,
      sprints: [
        {
          sprint: 1,
          startDate: "2026-12-01",
          endDate: "2026-12-07",
          goal: "Sprint 1",
          focusSkillIds: ["python"],
          items: [
            {
              id: "i1",
              kind: "learn",
              refId: "res_python_docs",
              title: "Python Docs",
              hours: 2,
              doneWhen: "Pass check",
              status: "in_review",
            },
          ],
          demoDay: { title: "Demo", completed: false },
        },
      ],
      currentSprintNumber: 1,
      todayIso: "2026-11-29",
    });
    expect(action.kind).toBe("proof_check");
  });

  it("rotation puts a fast SQL/JS/HTML team first and adapts ticket level on pass vs fail", () => {
    const p1 = makeProfile("example_1");
    const teams = selectRotationTeams(p1, ROLES, TICKETS);
    expect(teams.length).toBeGreaterThanOrEqual(2);
    const firstTicket = pickNextRotationTicket(teams[0]!.teamId, [], TICKETS, true);
    expect(["sql", "javascript", "html"]).toContain(firstTicket?.type);

    // If a level 1 ticket fails (< 0.7), stay at level 1 on a different skill
    const failedEv: TicketEvidence = {
      ticketId: "DL-101",
      skillIds: ["python", "basic_mathematics"],
      level: 1,
      passedTests: 1,
      totalTests: 4,
      hintsUsed: 0,
      score: 0.25,
      attempts: 1,
      lastAttemptAt: "2026-11-29T00:00:00.000Z",
    };
    const nextAfterFail = pickNextRotationTicket("ai", [failedEv], TICKETS, false);
    expect(nextAfterFail?.id).not.toBe("DL-101");
    expect(nextAfterFail?.level).toBeLessThanOrEqual(2);

    const scores = computeRotationScores(
      p1,
      ROLES,
      {},
      { ai: { rating: 5 }, data: { rating: 4 } },
      TICKETS
    );
    expect(["ai_ml_engineer", "data_scientist"]).toContain(scores[0]?.roleId);
  });
});
