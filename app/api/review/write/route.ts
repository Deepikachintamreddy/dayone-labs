import { NextResponse } from "next/server";
import { z } from "zod";
import { callGeminiJSON, detectExampleId, filterValidIds } from "@/lib/ai/client";
import { compactProfileSummary, SYSTEM_PROMPTS } from "@/lib/ai/prompts";
import {
  PerformanceReviewOutputSchema,
  type PerformanceReviewOutput,
} from "@/lib/ai/schemas";
import { ROLE_MAP, SKILL_MAP } from "@/lib/data";
import { gaps, hireReadiness, skillLevels } from "@/lib/engine";
import type {
  AuditPayload,
  ProofCheckEvidence,
  StudentProfile,
  TicketEvidence,
} from "@/lib/types";

const RequestSchema = z.object({
  profile: z.object({
    id: z.string(),
    name: z.string(),
    degree: z.string(),
    branch: z.string(),
    year: z.string(),
    experienceLevel: z.enum(["beginner", "intermediate", "advanced"]),
    selfRatings: z.record(z.string(), z.number()),
    interestTags: z.array(z.string()),
    goalRoleId: z.string(),
    hoursPerWeek: z.number(),
    targetWeeks: z.number(),
    avatarColor: z.string(),
    examMode: z.boolean(),
    createdAt: z.string(),
  }),
  roleId: z.string(),
  ticketEvidence: z.record(
    z.string(),
    z.object({
      ticketId: z.string(),
      skillIds: z.array(z.string()),
      level: z.number(),
      passedTests: z.number(),
      totalTests: z.number(),
      hintsUsed: z.number(),
      score: z.number(),
      attempts: z.number(),
      lastAttemptAt: z.string(),
    })
  ),
  proofChecks: z
    .array(
      z.object({
        skillId: z.string(),
        levelAchieved: z.number(),
        averageScore: z.number(),
        passed: z.boolean(),
        checkedAt: z.string(),
      })
    )
    .optional(),
  exampleId: z.string().nullable().optional(),
});

function deriveExistingLabel(
  existingSkillIds: string[],
  roleTitle: string
): string {
  const set = new Set(existingSkillIds);
  if (set.has("html") && set.has("css") && set.has("javascript")) {
    return "Frontend Fundamentals";
  }
  if (set.has("python") && (set.has("basic_mathematics") || set.has("statistics"))) {
    return "Python & Quantitative Foundations";
  }
  if (existingSkillIds.length > 0) {
    return existingSkillIds
      .slice(0, 3)
      .map((id) => SKILL_MAP[id]?.name ?? id)
      .join(", ");
  }
  return `Starting ${roleTitle} Foundations`;
}

export async function POST(req: Request) {
  try {
    const json: unknown = await req.json();
    const parsed = RequestSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid performance review payload." },
        { status: 400 }
      );
    }

    const profile = parsed.data.profile as StudentProfile;
    const role = ROLE_MAP[parsed.data.roleId];
    if (!role) {
      return NextResponse.json({ error: "Target role not found." }, { status: 404 });
    }

    const evidenceList = Object.values(
      parsed.data.ticketEvidence
    ) as TicketEvidence[];
    const proofChecks = (parsed.data.proofChecks ?? []) as ProofCheckEvidence[];
    const levels = skillLevels(
      evidenceList,
      profile.selfRatings,
      Object.keys(SKILL_MAP),
      proofChecks
    );
    const readiness = hireReadiness(levels, role);
    const roleGaps = gaps(levels, role, SKILL_MAP);

    const existingSkills = roleGaps
      .filter((g) => g.current >= 2 || g.gap === 0)
      .map((g) => g.skillId);
    const missingOrGapSkills = roleGaps
      .filter((g) => g.gap > 0)
      .sort((a, b) => b.priority - a.priority || b.gap - a.gap)
      .map((g) => g.skillId);

    const totalMissingHours = roleGaps.reduce(
      (sum, g) => sum + g.estimatedHours,
      0
    );
    const allowedRoleSkills = new Set(role.skills.map((s) => s.skillId));

    const existingLabel = deriveExistingLabel(existingSkills, role.title);
    const topDevelopSkills = roleGaps
      .filter((g) => g.gap >= 2 || g.verified === 0)
      .filter((g) => !["html", "css", "javascript"].includes(g.skillId))
      .map((g) => g.skillId);
    const defaultDevelopSkills =
      topDevelopSkills.length > 0
        ? topDevelopSkills.slice(0, 6)
        : missingOrGapSkills.slice(0, 5);

    const hiddenStrengths = roleGaps
      .filter((g) => g.verified > g.selfRated)
      .map((g) => g.skillName);

    const resolvedExampleId = detectExampleId(profile, parsed.data.exampleId);

    const auditInputs: AuditPayload["auditInputs"] = [
      { label: "Target Role", value: role.title },
      { label: "Verified Hire Readiness", value: `${readiness}%` },
      { label: "Existing / Self-rated", value: existingLabel },
      {
        label: "Top Gaps",
        value:
          defaultDevelopSkills
            .map((id) => SKILL_MAP[id]?.name ?? id)
            .join(", ") || "None",
      },
      { label: "Estimated Learning Hours", value: `${totalMissingHours}h` },
    ];

    const userPrompt = `
Student: ${compactProfileSummary(profile)}
Target Role: ${role.title} (${role.teamName})
Computed Hire Readiness: ${readiness}%
Existing Skills Label: ${existingLabel}
Skills with Gaps (by priority): ${roleGaps
      .filter((g) => g.gap > 0)
      .map((g) => `${g.skillId} (current ${g.current}/${g.target}, verified ${g.verified}, ${g.estimatedHours}h)`)
      .join("; ")}
Hidden strengths: ${hiddenStrengths.join(", ") || "None yet"}

Write Meera's structured Performance Review from these exact computed facts.
Use existingSkillsLabel="${existingLabel}" and choose skillsToDevelop strictly from [${missingOrGapSkills.join(", ")}].
`.trim();

    const fallback = (): PerformanceReviewOutput => ({
      summary: `Your verified Hire Readiness for ${role.title} is ${readiness}%. You bring ${existingLabel}, and closing ${defaultDevelopSkills.length} key gaps takes about ${totalMissingHours} hours across your sprints.`,
      existingSkillsLabel: existingLabel,
      skillsToDevelop: defaultDevelopSkills,
      identifiedGap: `No verified full-stack or production proof yet in ${defaultDevelopSkills
        .slice(0, 4)
        .map((id) => SKILL_MAP[id]?.name ?? id)
        .join(", ")}.`,
      recommendedNextStep: `Verify your foundation with 1-2 quick tickets, then start your structured sprint plan for ${defaultDevelopSkills
        .slice(0, 3)
        .map((id) => SKILL_MAP[id]?.name ?? id)
        .join(", ")}.`,
      encouragement:
        "You already have a strong base to build on—each passed ticket and proof check raises your verified readiness immediately.",
    });

    const result = await callGeminiJSON({
      taskKey: "performanceReview",
      demoCacheSubKey: role.id,
      systemPrompt: SYSTEM_PROMPTS.performanceReview,
      userPrompt,
      schema: PerformanceReviewOutputSchema,
      exampleId: resolvedExampleId,
      fallback,
    });

    if (result.demoBlocked) {
      return NextResponse.json(
        { error: result.errorMessage, demoMode: true },
        { status: 200 }
      );
    }

    const filteredDevelop = filterValidIds(
      result.data.skillsToDevelop,
      allowedRoleSkills
    );

    const finalData: PerformanceReviewOutput = {
      ...result.data,
      skillsToDevelop:
        filteredDevelop.length > 0 ? filteredDevelop : defaultDevelopSkills,
    };

    const meta: AuditPayload = {
      usedFallback: result.usedFallback,
      source: result.source,
      model: result.model,
      auditInputs,
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json({
      data: finalData,
      readiness,
      gaps: roleGaps,
      meta,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to generate performance review right now." },
      { status: 500 }
    );
  }
}
