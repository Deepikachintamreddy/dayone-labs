import { NextResponse } from "next/server";
import { z } from "zod";
import { callGeminiJSON, detectExampleId, filterValidIds } from "@/lib/ai/client";
import { compactProfileSummary, SYSTEM_PROMPTS } from "@/lib/ai/prompts";
import { CareerMatchOutputSchema, type CareerMatchOutput } from "@/lib/ai/schemas";
import { ROLE_MAP, ROLES, SKILL_MAP, TICKETS } from "@/lib/data";
import { computeRotationScores } from "@/lib/engine";
import type { AuditPayload, StudentProfile, TicketEvidence } from "@/lib/types";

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
  rotationEnjoyment: z.record(
    z.string(),
    z.object({
      rating: z.number().min(1).max(5),
      note: z.string().optional(),
    })
  ),
  isEarlyEstimate: z.boolean().optional(),
  exampleId: z.string().nullable().optional(),
});

export async function POST(req: Request) {
  try {
    const json: unknown = await req.json();
    const parsed = RequestSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid career match payload." },
        { status: 400 }
      );
    }

    const profile = parsed.data.profile as StudentProfile;
    const evidence = parsed.data.ticketEvidence as Record<string, TicketEvidence>;
    const enjoyment = parsed.data.rotationEnjoyment;
    const resolvedExampleId = detectExampleId(profile, parsed.data.exampleId);

    const scoredRoles = computeRotationScores(
      profile,
      ROLES,
      evidence,
      enjoyment,
      TICKETS
    );

    const topCandidates = scoredRoles.slice(0, 3);
    const candidateRoleIds = topCandidates.map((c) => c.roleId);
    const validRoleSet = new Set(candidateRoleIds);

    const primaryRole = ROLE_MAP[candidateRoleIds[0]!]!;
    const secondaryRole = ROLE_MAP[candidateRoleIds[1] ?? candidateRoleIds[0]!]!;

    const allowedSkillSet = new Set([
      ...primaryRole.skills.map((s) => s.skillId),
      ...secondaryRole.skills.map((s) => s.skillId),
    ]);

    const evidenceSummary = Object.values(evidence)
      .map((e) => `${e.ticketId} score ${e.score}`)
      .join(", ");
    const enjoymentSummary = Object.entries(enjoyment)
      .map(([team, e]) => `${team}: ${e.rating}/5${e.note ? ` (${e.note})` : ""}`)
      .join(", ");

    const auditInputs: AuditPayload["auditInputs"] = [
      { label: "Profile", value: `${profile.degree} ${profile.branch} (${profile.year})` },
      { label: "Goal at join", value: profile.goalRoleId === "not_sure" ? "Not sure" : profile.goalRoleId },
      { label: "Ticket performance (40%)", value: evidenceSummary || "Using initial baseline" },
      { label: "Team enjoyment (35%)", value: enjoymentSummary || "Not rated yet" },
      {
        label: "Top engine scores (40/35/25)",
        value: topCandidates
          .map((c) => `${ROLE_MAP[c.roleId]?.title ?? c.roleId}: ${c.compositeScore}/100`)
          .join(" | "),
      },
    ];

    const candidateDetails = topCandidates.map((c) => {
      const r = ROLE_MAP[c.roleId]!;
      return {
        roleId: r.id,
        title: r.title,
        compositeScore: c.compositeScore,
        skillIds: r.skills.map((s) => s.skillId),
        beginnerProject: r.projectIdeas[0]?.title ?? r.title,
      };
    });

    const userPrompt = `
Student: ${compactProfileSummary(profile)}
Rotation Evidence: ${evidenceSummary || "No tickets submitted yet"}
Enjoyment Ratings: ${enjoymentSummary || "None"}
Ranked Candidate Roles (40% performance + 35% enjoyment + 25% fit):
${JSON.stringify(candidateDetails, null, 2)}

Select 1 or 2 recommendedRoleIds from [${candidateRoleIds.join(", ")}].
Select recommendedSkillIds ONLY from the skills of those recommended roles.
Mention their actual ticket scores and enjoyment ratings in whyYou, and include a beginner project from the role in suggestedAction.
`.trim();

    const fallbackSkills = Array.from(
      new Set([
        ...primaryRole.skills.slice(0, 4).map((s) => s.skillId),
        ...secondaryRole.skills.slice(0, 2).map((s) => s.skillId),
      ])
    ).slice(0, 5);

    const beginnerProject =
      primaryRole.projectIdeas.find((p) => p.level === "beginner") ??
      primaryRole.projectIdeas[0];

    const fallback = (): CareerMatchOutput => ({
      recommendedRoleIds: [primaryRole.id, secondaryRole.id].filter(
        (v, i, arr) => arr.indexOf(v) === i
      ),
      whyYou: `Based on your ${profile.branch} background, interests in ${profile.interestTags.join(", ")}, ${evidenceSummary ? `ticket results (${evidenceSummary})` : "rotation check"}, and team enjoyment (${enjoymentSummary || "positive signal"}), ${primaryRole.title} (${topCandidates[0]?.compositeScore}/100) and ${secondaryRole.title} (${topCandidates[1]?.compositeScore}/100) are your strongest matches.`,
      suggestedNextStep: `Join the ${primaryRole.teamName} as a ${primaryRole.title} Intern and build verified proof in ${fallbackSkills.slice(0, 3).map((id) => SKILL_MAP[id]?.name ?? id).join(", ")}.`,
      recommendedSkillIds: fallbackSkills,
      suggestedAction: beginnerProject
        ? `Start the beginner project "${beginnerProject.title}" (${beginnerProject.estimatedHours}h) after verifying your core tickets.`
        : `Complete 2 foundation tickets in ${primaryRole.teamName} this week.`,
    });

    const result = await callGeminiJSON({
      taskKey: "careerMatch",
      systemPrompt: SYSTEM_PROMPTS.careerMatch,
      userPrompt,
      schema: CareerMatchOutputSchema,
      exampleId: resolvedExampleId,
      fallback,
    });

    if (result.demoBlocked) {
      return NextResponse.json(
        { error: result.errorMessage, demoMode: true },
        { status: 200 }
      );
    }

    const cleanRoleIds = filterValidIds(result.data.recommendedRoleIds, validRoleSet);
    const finalRoleIds =
      cleanRoleIds.length > 0 ? cleanRoleIds.slice(0, 2) : [primaryRole.id, secondaryRole.id];

    const allowedForChosen = new Set(
      finalRoleIds.flatMap((rid) => ROLE_MAP[rid]?.skills.map((s) => s.skillId) ?? [])
    );
    const cleanSkillIds = filterValidIds(
      result.data.recommendedSkillIds,
      allowedForChosen.size > 0 ? allowedForChosen : allowedSkillSet
    );

    const finalData: CareerMatchOutput = {
      ...result.data,
      recommendedRoleIds: finalRoleIds,
      recommendedSkillIds:
        cleanSkillIds.length > 0 ? cleanSkillIds : fallbackSkills,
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
      compositeScores: topCandidates,
      meta,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to compute career match right now." },
      { status: 500 }
    );
  }
}
