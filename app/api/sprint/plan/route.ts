import { NextResponse } from "next/server";
import { z } from "zod";
import { callGeminiJSON, detectExampleId } from "@/lib/ai/client";
import { compactProfileSummary, SYSTEM_PROMPTS } from "@/lib/ai/prompts";
import { SprintPlanOutputSchema, type SprintPlanOutput } from "@/lib/ai/schemas";
import {
  buildCandidateIdsForRole,
  hydrateSprintsFromAi,
} from "@/lib/ai/sprintHelpers";
import { ROLE_MAP, SKILL_MAP, TICKETS } from "@/lib/data";
import {
  gaps,
  groupPhases,
  hireReadiness,
  planSprints,
  skillLevels,
} from "@/lib/engine";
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
  ticketEvidence: z
    .record(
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
    )
    .optional(),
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
  overrideHoursPerWeek: z.number().min(2).max(40).optional(),
  overrideTargetWeeks: z.number().min(4).max(52).optional(),
  startDateIso: z.string().optional(),
  exampleId: z.string().nullable().optional(),
});

export async function POST(req: Request) {
  try {
    const json: unknown = await req.json();
    const parsed = RequestSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid sprint plan request." },
        { status: 400 }
      );
    }

    const profile = parsed.data.profile as StudentProfile;
    const role = ROLE_MAP[parsed.data.roleId];
    if (!role) {
      return NextResponse.json({ error: "Target role not found." }, { status: 404 });
    }

    const hoursPerWeek = parsed.data.overrideHoursPerWeek ?? profile.hoursPerWeek;
    const targetWeeks = parsed.data.overrideTargetWeeks ?? profile.targetWeeks;
    const startDateIso =
      parsed.data.startDateIso?.slice(0, 10) ||
      new Date().toISOString().slice(0, 10);

    const evidenceList = Object.values(
      parsed.data.ticketEvidence ?? {}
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

    const planResult = planSprints(
      roleGaps,
      hoursPerWeek,
      targetWeeks,
      SKILL_MAP
    );

    const { validTicketIds, validResourceIds, validProjectIds } =
      buildCandidateIdsForRole(role.id);

    const resolvedExampleId = detectExampleId(profile, parsed.data.exampleId);

    const auditInputs: AuditPayload["auditInputs"] = [
      { label: "Target Role", value: role.title },
      { label: "Budget", value: `${hoursPerWeek}h/week x ${targetWeeks} weeks` },
      {
        label: "Feasibility",
        value: planResult.feasible
          ? `Feasible (${planResult.totalRequiredHours}h required / ${planResult.availableHours}h learning capacity)`
          : `Over capacity (${planResult.totalRequiredHours}h needed vs ${planResult.availableHours}h)`,
      },
      {
        label: "Topological Skill Order",
        value: planResult.orderedSkills
          .map((id) => SKILL_MAP[id]?.name ?? id)
          .join(" -> "),
      },
    ];

    const fallback = (): SprintPlanOutput => ({
      sprints: hydrateSprintsFromAi({
        aiSprints: [],
        skeletons: planResult.sprints,
        roleId: role.id,
        hoursPerWeek,
        startDateIso,
        readiness,
        validTicketIds,
        validResourceIds,
        validProjectIds,
      }).map((sp) => ({
        sprint: sp.sprint,
        goal: sp.goal,
        items: sp.items.map((it) => ({
          id: it.id,
          kind: it.kind,
          refId: it.refId,
          skillId: it.skillId,
          title: it.title,
          hours: it.hours,
          doneWhen: it.doneWhen,
        })),
        demoDay: sp.demoDay.title,
      })),
    });

    const candidateTicketList = TICKETS.filter((t) =>
      role.skills.some((rs) => rs.skillId === t.skillIds[0])
    )
      .slice(0, 20)
      .map((t) => `${t.id} (${t.title}, skills: ${t.skillIds.join(",")}, ${t.estimatedMinutes}m)`)
      .join("\n");

    const userPrompt = `
Student: ${compactProfileSummary(profile)}
Target Role: ${role.title}
Weekly Budget: ${hoursPerWeek}h/week across ${targetWeeks} sprints.
Skeletons (never exceed each sprint's totalHoursBudget):
${JSON.stringify(planResult.sprints)}

Available Ticket IDs:
${candidateTicketList}

Available Resource IDs per focus skill:
${planResult.orderedSkills
  .map((sid) => {
    const sk = SKILL_MAP[sid];
    return `${sid}: ${sk?.resources.map((r) => `${r.id} (${r.title})`).join(", ") ?? "none"}`;
  })
  .join("\n")}

Available Project IDs:
${role.projectIdeas.map((p) => `${p.id} (${p.level}: ${p.title})`).join("\n")}

Fill every sprint from 1 to ${planResult.sprints.length} using ONLY the IDs above, and include an Assigned Project in the last 2 sprints.
`.trim();

    const result = await callGeminiJSON({
      taskKey: "sprintPlan",
      demoCacheSubKey: `${role.id}_${hoursPerWeek}x${targetWeeks}`,
      systemPrompt: SYSTEM_PROMPTS.sprintPlan,
      userPrompt,
      schema: SprintPlanOutputSchema,
      exampleId: resolvedExampleId,
      fallback,
    });

    if (result.demoBlocked) {
      return NextResponse.json(
        { error: result.errorMessage, demoMode: true },
        { status: 200 }
      );
    }

    const hydrated = hydrateSprintsFromAi({
      aiSprints: result.data.sprints,
      skeletons: planResult.sprints,
      roleId: role.id,
      hoursPerWeek,
      startDateIso,
      readiness,
      validTicketIds,
      validResourceIds,
      validProjectIds,
    });

    const phases = groupPhases(hydrated, SKILL_MAP);

    const meta: AuditPayload = {
      usedFallback: result.usedFallback,
      source: result.source,
      model: result.model,
      auditInputs,
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json({
      data: {
        sprints: hydrated,
        phases,
        planResult,
      },
      meta,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to build sprint plan right now." },
      { status: 500 }
    );
  }
}
