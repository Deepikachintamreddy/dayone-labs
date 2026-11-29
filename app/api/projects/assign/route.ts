import { NextResponse } from "next/server";
import { z } from "zod";
import { callGeminiJSON, detectExampleId } from "@/lib/ai/client";
import { compactProfileSummary, SYSTEM_PROMPTS } from "@/lib/ai/prompts";
import { ProjectAssignOutputSchema, type ProjectAssignOutput } from "@/lib/ai/schemas";
import { ROLE_MAP, SKILL_MAP } from "@/lib/data";
import { gaps, skillLevels } from "@/lib/engine";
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
  roleId: z.string(),
  ticketEvidence: z.record(z.string(), z.any()).optional(),
  exampleId: z.string().nullable().optional(),
});

export async function POST(req: Request) {
  try {
    const json: unknown = await req.json();
    const parsed = RequestSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid project request." }, { status: 400 });
    }

    const profile = parsed.data.profile as StudentProfile;
    const role = ROLE_MAP[parsed.data.roleId];
    if (!role) {
      return NextResponse.json({ error: "Role not found." }, { status: 404 });
    }

    const levels = skillLevels(
      Object.values(parsed.data.ticketEvidence ?? {}) as TicketEvidence[],
      profile.selfRatings,
      Object.keys(SKILL_MAP),
      []
    );
    const roleGaps = gaps(levels, role, SKILL_MAP);
    const topGapNames = roleGaps
      .filter((g) => g.gap > 0)
      .slice(0, 4)
      .map((g) => g.skillName);

    const resolvedExampleId = detectExampleId(profile, parsed.data.exampleId);
    const ideas = role.projectIdeas;
    const p1 = ideas[0]!;
    const p2 = ideas[1] ?? ideas[0]!;
    const p3 = ideas[2] ?? ideas[ideas.length - 1]!;

    const auditInputs: AuditPayload["auditInputs"] = [
      { label: "Target Role", value: role.title },
      { label: "Top Skill Gaps", value: topGapNames.join(", ") || "None" },
      { label: "Candidate Projects", value: ideas.map((i) => i.id).join(", ") },
    ];

    const fallback = (): ProjectAssignOutput => ({
      projects: [
        {
          projectId: p1.id,
          slot: "confidence",
          title: p1.title,
          whyForYou: `Confidence builder matching your ${profile.branch} background and starter skills.`,
          skillsCovered: p1.skillIds,
          gapsClosed: p1.skillIds.slice(0, 2),
          steps: [
            "Initialize repository with a clear README and folder layout.",
            "Set up sample input data and deterministic test cases.",
            "Implement the core logic cleanly without external bloat.",
            "Add input validation and friendly error handling.",
            "Verify all acceptance criteria and push to GitHub.",
          ],
          acceptanceCriteria: p1.acceptanceCriteria,
          estimatedHours: p1.estimatedHours,
        },
        {
          projectId: p2.id,
          slot: "gap_closer",
          title: p2.title,
          whyForYou: `Directly closes your highest-priority gaps in ${topGapNames.slice(0, 2).join(" & ") || role.title}.`,
          skillsCovered: p2.skillIds,
          gapsClosed: p2.skillIds,
          steps: [
            "Design data schema and module interfaces first.",
            "Build the core feature slice end to end.",
            "Write automated tests covering normal and edge cases.",
            "Document architecture decisions and trade-offs in README.",
            "Run full test suite and prepare a 2-minute walkthrough.",
          ],
          acceptanceCriteria: p2.acceptanceCriteria,
          estimatedHours: p2.estimatedHours,
        },
        {
          projectId: p3.id,
          slot: "stretch",
          title: p3.title,
          whyForYou: `Portfolio-grade stretch deliverable for ${role.title} interviews.`,
          skillsCovered: p3.skillIds,
          gapsClosed: p3.skillIds,
          steps: [
            "Scope MVP milestones and benchmark criteria.",
            "Implement core pipeline or service with clean abstractions.",
            "Add observability, error recovery, and automated checks.",
            "Benchmark latency, accuracy, or mobile responsiveness.",
            "Deploy live preview or reproducible setup script.",
          ],
          acceptanceCriteria: p3.acceptanceCriteria,
          estimatedHours: p3.estimatedHours,
        },
      ],
    });

    const result = await callGeminiJSON({
      taskKey: "projectAssign",
      demoCacheSubKey: role.id,
      systemPrompt: SYSTEM_PROMPTS.projectAssign,
      userPrompt: `Student: ${compactProfileSummary(profile)}\nRole: ${role.title}\nGaps: ${topGapNames.join(", ")}\nCandidate projectIdeas:\n${JSON.stringify(ideas, null, 2)}`,
      schema: ProjectAssignOutputSchema,
      exampleId: resolvedExampleId,
      fallback,
    });

    if (result.demoBlocked) {
      return NextResponse.json(
        { error: result.errorMessage, demoMode: true },
        { status: 200 }
      );
    }

    const meta: AuditPayload = {
      usedFallback: result.usedFallback,
      source: result.source,
      model: result.model,
      auditInputs,
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json({ data: result.data, meta });
  } catch {
    return NextResponse.json(
      { error: "Unable to assign projects right now." },
      { status: 500 }
    );
  }
}
