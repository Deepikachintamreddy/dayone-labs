import { NextResponse } from "next/server";
import { z } from "zod";
import { callGeminiJSON, detectExampleId } from "@/lib/ai/client";
import { compactProfileSummary, SYSTEM_PROMPTS } from "@/lib/ai/prompts";
import {
  ProofCheckGradeSchema,
  ProofCheckQuestionsSchema,
  type ProofCheckGradeOutput,
  type ProofCheckQuestionsOutput,
} from "@/lib/ai/schemas";
import { SKILL_MAP } from "@/lib/data";
import type { AuditPayload, StudentProfile } from "@/lib/types";

const RequestSchema = z.object({
  mode: z.enum(["generate", "grade"]),
  skillId: z.string(),
  targetLevel: z.number().int().min(1).max(5).default(1),
  answers: z
    .array(
      z.object({
        id: z.string(),
        prompt: z.string(),
        answer: z.string(),
      })
    )
    .optional(),
  profile: z
    .object({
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
    })
    .nullable()
    .optional(),
  exampleId: z.string().nullable().optional(),
});

export async function POST(req: Request) {
  try {
    const json: unknown = await req.json();
    const parsed = RequestSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid proof check request." },
        { status: 400 }
      );
    }

    const skill = SKILL_MAP[parsed.data.skillId];
    if (!skill) {
      return NextResponse.json({ error: "Skill not found." }, { status: 404 });
    }

    const profile = (parsed.data.profile ?? null) as StudentProfile | null;
    const resolvedExampleId = detectExampleId(profile, parsed.data.exampleId);

    const auditInputs: AuditPayload["auditInputs"] = [
      { label: "Skill", value: skill.name },
      { label: "Target Level", value: `Level ${parsed.data.targetLevel}` },
      { label: "Mode", value: parsed.data.mode },
    ];

    if (parsed.data.mode === "generate") {
      const fallback = (): ProofCheckQuestionsOutput => ({
        questions: [
          {
            id: "q1",
            kind: "conceptual",
            prompt: `In your own words, what problem does ${skill.name} solve and when would you avoid a naive approach?`,
          },
          {
            id: "q2",
            kind: "applied",
            prompt: `Describe a concrete edge case or bug you would test first when applying ${skill.name} on a real team ticket.`,
          },
        ],
      });

      const result = await callGeminiJSON({
        taskKey: "proofCheckGenerate",
        demoCacheSubKey: skill.id,
        systemPrompt: SYSTEM_PROMPTS.proofCheckGenerate,
        userPrompt: `Skill: ${skill.name} (target level ${parsed.data.targetLevel})\nStudent: ${profile ? compactProfileSummary(profile) : "Intern"}`,
        schema: ProofCheckQuestionsSchema,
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
    }

    const answers = parsed.data.answers ?? [];
    if (answers.length !== 2) {
      return NextResponse.json(
        { error: "Please answer both verification questions." },
        { status: 400 }
      );
    }

    const wordCounts = answers.map(
      (a) => a.answer.trim().split(/\s+/).filter(Boolean).length
    );

    const heuristicGrade = (): ProofCheckGradeOutput => {
      const results = answers.map((a, idx) => {
        const wc = wordCounts[idx] ?? 0;
        const score = wc >= 15 ? 8 : wc >= 8 ? 6 : 4;
        return {
          id: a.id,
          score,
          feedback:
            score >= 6
              ? `Clear explanation (${wc} words) covering core ${skill.name} reasoning.`
              : `Brief answer (${wc} words). Add a concrete example and edge case to pass.`,
        };
      });
      const avg =
        Math.round(
          ((results[0]!.score + results[1]!.score) / 2) * 10
        ) / 10;
      return {
        results,
        averageScore: avg,
        passed: avg >= 6,
      };
    };

    const result = await callGeminiJSON({
      taskKey: "proofCheckGrade",
      demoCacheSubKey: skill.id,
      systemPrompt: SYSTEM_PROMPTS.proofCheckGrade,
      userPrompt: `Skill: ${skill.name}\nQuestions & Student Answers:\n${JSON.stringify(answers, null, 2)}`,
      schema: ProofCheckGradeSchema,
      exampleId: resolvedExampleId,
      fallback: heuristicGrade,
    });

    if (result.demoBlocked) {
      return NextResponse.json(
        { error: result.errorMessage, demoMode: true },
        { status: 200 }
      );
    }

    // Ensure averageScore and passed match deterministic math (>= 6)
    const computedAvg =
      Math.round(
        ((result.data.results[0]!.score + result.data.results[1]!.score) / 2) *
          10
      ) / 10;
    // Also honor answer depth in demo-cache when student writes an empty/too-short response
    const tooShort = wordCounts.some((wc) => wc < 4);
    const finalGrade: ProofCheckGradeOutput = tooShort
      ? heuristicGrade()
      : {
          results: result.data.results,
          averageScore: computedAvg,
          passed: computedAvg >= 6,
        };

    const meta: AuditPayload = {
      usedFallback: result.usedFallback,
      source: result.source,
      model: result.model,
      auditInputs: [
        ...auditInputs,
        { label: "Average Score", value: `${finalGrade.averageScore}/10` },
      ],
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json({ data: finalGrade, meta });
  } catch {
    return NextResponse.json(
      { error: "Unable to run proof check right now." },
      { status: 500 }
    );
  }
}
