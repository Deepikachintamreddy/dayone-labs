import { NextResponse } from "next/server";
import { z } from "zod";
import { callGeminiJSON, detectExampleId, filterValidIds } from "@/lib/ai/client";
import { SYSTEM_PROMPTS } from "@/lib/ai/prompts";
import { JdAnalyzeOutputSchema, type JdAnalyzeOutput } from "@/lib/ai/schemas";
import { ROLE_MAP, ROLES, SKILL_MAP, SKILLS } from "@/lib/data";
import type { AuditPayload } from "@/lib/types";

const RequestSchema = z.object({
  jdText: z.string().min(20),
  profile: z
    .object({
      id: z.string(),
      name: z.string(),
    })
    .nullable()
    .optional(),
  exampleId: z.string().nullable().optional(),
});

function extractJdDeterministically(jdText: string): JdAnalyzeOutput {
  const lower = jdText.toLowerCase();
  const matchedSkillIds: string[] = [];
  for (const sk of SKILLS) {
    const terms = [sk.name.toLowerCase(), sk.id.replace(/_/g, " ")];
    if (terms.some((t) => lower.includes(t))) {
      matchedSkillIds.push(sk.id);
    }
  }

  let matchedRoleId: string | null = null;
  let bestScore = 0;
  for (const role of ROLES) {
    const overlap = role.skills.filter((s) =>
      matchedSkillIds.includes(s.skillId)
    ).length;
    if (overlap > bestScore) {
      bestScore = overlap;
      matchedRoleId = role.id;
    }
  }

  const seniority =
    lower.includes("senior") || lower.includes("5+ years")
      ? "Senior"
      : lower.includes("intern") || lower.includes("fresher") || lower.includes("0-1")
      ? "Intern / Fresher"
      : "Junior / Entry-Level";

  return {
    roleTitle: matchedRoleId
      ? ROLE_MAP[matchedRoleId]!.title
      : "Software / Tech Engineer",
    matchedRoleId,
    seniority,
    requiredSkillIds:
      matchedSkillIds.length > 0
        ? matchedSkillIds
        : ["python", "sql", "git"],
    unmatchedTerms: lower.includes("graphql")
      ? ["GraphQL"]
      : lower.includes("aws")
      ? ["AWS"]
      : [],
    responsibilities: [
      "Build and test production features with teammates",
      "Write clean, maintainable code and review pull requests",
      "Collaborate on debugging and improving system reliability",
    ],
  };
}

export async function POST(req: Request) {
  try {
    const json: unknown = await req.json();
    const parsed = RequestSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Paste at least 20 characters of a job description." },
        { status: 400 }
      );
    }

    const { jdText } = parsed.data;
    const validSkillIds = new Set(SKILLS.map((s) => s.id));
    const validRoleIds = new Set(ROLES.map((r) => r.id));
    const resolvedExampleId = detectExampleId(
      parsed.data.profile ?? null,
      parsed.data.exampleId
    );

    const det = extractJdDeterministically(jdText);

    const auditInputs: AuditPayload["auditInputs"] = [
      { label: "JD length", value: `${jdText.trim().split(/\s+/).length} words` },
      { label: "Detected skills", value: det.requiredSkillIds.join(", ") },
      { label: "Closest role", value: det.matchedRoleId ?? "Custom" },
    ];

    const result = await callGeminiJSON({
      taskKey: "jdAnalyze",
      systemPrompt: SYSTEM_PROMPTS.jdAnalyze,
      userPrompt: `Job Description:
${jdText.slice(0, 3000)}

Valid skillIds: ${Array.from(validSkillIds).join(", ")}
Valid roleIds: ${Array.from(validRoleIds).join(", ")}`,
      schema: JdAnalyzeOutputSchema,
      exampleId: resolvedExampleId,
      fallback: () => det,
    });

    if (result.demoBlocked) {
      return NextResponse.json(
        { error: result.errorMessage, demoMode: true },
        { status: 200 }
      );
    }

    const cleanSkills = filterValidIds(
      result.data.requiredSkillIds,
      validSkillIds
    );
    const cleanRoleId =
      result.data.matchedRoleId && validRoleIds.has(result.data.matchedRoleId)
        ? result.data.matchedRoleId
        : det.matchedRoleId;

    const finalData: JdAnalyzeOutput = {
      ...result.data,
      matchedRoleId: cleanRoleId,
      requiredSkillIds:
        cleanSkills.length > 0 ? cleanSkills : det.requiredSkillIds,
    };

    const meta: AuditPayload = {
      usedFallback: result.usedFallback,
      source: result.source,
      model: result.model,
      auditInputs,
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json({ data: finalData, meta });
  } catch {
    return NextResponse.json(
      { error: "Unable to analyze job description right now." },
      { status: 500 }
    );
  }
}
