import { NextResponse } from "next/server";
import { z } from "zod";
import { callGeminiJSON, detectExampleId } from "@/lib/ai/client";
import { compactProfileSummary, SYSTEM_PROMPTS } from "@/lib/ai/prompts";
import { SprintReplanOutputSchema, type SprintReplanOutput } from "@/lib/ai/schemas";
import {
  buildCandidateIdsForRole,
  hydrateSprintsFromAi,
} from "@/lib/ai/sprintHelpers";
import { ROLE_MAP, SKILL_MAP } from "@/lib/data";
import { gaps, hireReadiness, planSprints, skillLevels } from "@/lib/engine";
import type {
  AuditPayload,
  ProofCheckEvidence,
  Sprint,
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
  reason: z.string(),
  newHoursPerWeek: z.number().min(2).max(40),
  currentSprintNumber: z.number().int().min(1).default(1),
  currentSprints: z.array(z.any()),
  ticketEvidence: z.record(z.string(), z.any()).optional(),
  proofChecks: z.array(z.any()).optional(),
  exampleId: z.string().nullable().optional(),
});

export interface SprintDiffSummary {
  added: Array<{ title: string; reason: string }>;
  removed: Array<{ title: string; reason: string }>;
  moved: Array<{ title: string; reason: string }>;
}

function computeSprintDiff(
  oldSprints: Sprint[],
  newSprints: Sprint[],
  reason: string
): SprintDiffSummary {
  const oldByRef = new Map<string, { sprint: number; title: string }>();
  const newByRef = new Map<string, { sprint: number; title: string }>();

  for (const sp of oldSprints) {
    for (const it of sp.items) {
      oldByRef.set(it.refId, { sprint: sp.sprint, title: it.title });
    }
  }
  for (const sp of newSprints) {
    for (const it of sp.items) {
      newByRef.set(it.refId, { sprint: sp.sprint, title: it.title });
    }
  }

  const added: SprintDiffSummary["added"] = [];
  const removed: SprintDiffSummary["removed"] = [];
  const moved: SprintDiffSummary["moved"] = [];

  for (const [ref, info] of newByRef.entries()) {
    const prev = oldByRef.get(ref);
    if (!prev) {
      added.push({
        title: `${info.title} (Sprint ${info.sprint})`,
        reason,
      });
    } else if (prev.sprint !== info.sprint) {
      moved.push({
        title: `${info.title}: Sprint ${prev.sprint} -> Sprint ${info.sprint}`,
        reason: `Rebalanced to fit weekly hour limit (${reason})`,
      });
    }
  }

  for (const [ref, prev] of oldByRef.entries()) {
    if (!newByRef.has(ref)) {
      removed.push({
        title: `${prev.title} (was Sprint ${prev.sprint})`,
        reason: `Trimmed or deferred due to ${reason}`,
      });
    }
  }

  // Ensure at least one visible move/trim note when hours changed so diff card is clear
  if (added.length === 0 && removed.length === 0 && moved.length === 0 && newSprints[0]) {
    moved.push({
      title: `Sprint ${newSprints[0].sprint} item hours scaled`,
      reason,
    });
  }

  return {
    added: added.slice(0, 5),
    removed: removed.slice(0, 5),
    moved: moved.slice(0, 5),
  };
}

export async function POST(req: Request) {
  try {
    const json: unknown = await req.json();
    const parsed = RequestSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid replan request." },
        { status: 400 }
      );
    }

    const profile = parsed.data.profile as StudentProfile;
    const role = ROLE_MAP[parsed.data.roleId] ?? ROLE_MAP.full_stack_developer!;
    const newHours = Math.max(2, parsed.data.newHoursPerWeek);
    const currentSprints = parsed.data.currentSprints as Sprint[];
    const currentNum = parsed.data.currentSprintNumber;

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

    const remainingWeeks = Math.max(
      4,
      currentSprints.length > 0
        ? currentSprints.length - currentNum + 1
        : profile.targetWeeks
    );

    const skeletonPlan = planSprints(
      roleGaps,
      newHours,
      remainingWeeks,
      SKILL_MAP
    );

    const { validTicketIds, validResourceIds, validProjectIds } =
      buildCandidateIdsForRole(role.id);

    const startDate =
      currentSprints.find((s) => s.sprint === currentNum)?.startDate ??
      new Date().toISOString().slice(0, 10);

    const recomputedRemaining = hydrateSprintsFromAi({
      aiSprints: [],
      skeletons: skeletonPlan.sprints,
      roleId: role.id,
      hoursPerWeek: newHours,
      startDateIso: startDate,
      readiness,
      validTicketIds,
      validResourceIds,
      validProjectIds,
    }).map((sp, idx) => ({
      ...sp,
      sprint: currentNum + idx,
    }));

    const keptPast = currentSprints.filter((s) => s.sprint < currentNum);
    const combinedDefault = [...keptPast, ...recomputedRemaining];

    const resolvedExampleId = detectExampleId(profile, parsed.data.exampleId);

    const auditInputs: AuditPayload["auditInputs"] = [
      { label: "Replan reason", value: parsed.data.reason },
      { label: "Target role", value: role.title },
      { label: "Previous hours/week", value: `${profile.hoursPerWeek}h` },
      { label: "New hours/week", value: `${newHours}h` },
      { label: "From sprint", value: `Sprint ${currentNum}` },
    ];

    const fallback = (): SprintReplanOutput => ({
      sprints: combinedDefault.map((sp) => ({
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
      changelog: [
        {
          change: `Adjusted Sprint ${currentNum}+ weekly load to ${newHours}h`,
          reason: parsed.data.reason,
        },
      ],
    });

    const result = await callGeminiJSON({
      taskKey: "sprintReplan",
      systemPrompt: SYSTEM_PROMPTS.sprintReplan,
      userPrompt: `Student: ${compactProfileSummary(profile)}\nReason: ${parsed.data.reason}\nNew weekly hours: ${newHours}\nSkeletons:\n${JSON.stringify(skeletonPlan.sprints)}`,
      schema: SprintReplanOutputSchema,
      exampleId: resolvedExampleId,
      fallback,
    });

    if (result.demoBlocked) {
      return NextResponse.json(
        { error: result.errorMessage, demoMode: true },
        { status: 200 }
      );
    }

    const hydratedAiRemaining = hydrateSprintsFromAi({
      aiSprints: result.data.sprints.map((s, idx) => ({
        ...s,
        sprint: idx + 1,
      })),
      skeletons: skeletonPlan.sprints,
      roleId: role.id,
      hoursPerWeek: newHours,
      startDateIso: startDate,
      readiness,
      validTicketIds,
      validResourceIds,
      validProjectIds,
    }).map((sp, idx) => ({
      ...sp,
      sprint: currentNum + idx,
    }));

    const finalSprints = [...keptPast, ...hydratedAiRemaining];
    const diff = computeSprintDiff(currentSprints, finalSprints, parsed.data.reason);

    const meta: AuditPayload = {
      usedFallback: result.usedFallback,
      source: result.source,
      model: result.model,
      auditInputs,
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json({
      data: {
        sprints: finalSprints,
        changelog: result.data.changelog,
        diff,
      },
      meta,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to replan sprint right now." },
      { status: 500 }
    );
  }
}
