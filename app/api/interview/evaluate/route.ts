import { NextResponse } from "next/server";
import { z } from "zod";
import { callGeminiJSON, detectExampleId } from "@/lib/ai/client";
import { compactProfileSummary, SYSTEM_PROMPTS } from "@/lib/ai/prompts";
import {
  InterviewEvaluateOutputSchema,
  type InterviewEvaluateOutput,
} from "@/lib/ai/schemas";
import { ROLE_MAP } from "@/lib/data";
import type { AuditPayload, StudentProfile } from "@/lib/types";

const RequestSchema = z.object({
  mode: z.enum(["technical", "hr", "mixed", "promotion"]),
  roleId: z.string(),
  question: z.string(),
  answer: z.string(),
  completedTicketIds: z.array(z.string()).default([]),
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
        { error: "Invalid interview evaluation request." },
        { status: 400 }
      );
    }

    const { mode, roleId, question, answer, completedTicketIds } = parsed.data;
    const role = ROLE_MAP[roleId];
    const profile = (parsed.data.profile ?? null) as StudentProfile | null;
    const resolvedExampleId = detectExampleId(profile, parsed.data.exampleId);

    const words = answer.trim().split(/\s+/).filter(Boolean).length;

    const auditInputs: AuditPayload["auditInputs"] = [
      { label: "Mode", value: mode.toUpperCase() },
      { label: "Role", value: role?.title ?? roleId },
      { label: "Completed tickets context", value: completedTicketIds.join(", ") || "None yet" },
      { label: "Answer length", value: `${words} words` },
    ];

    const heuristicScore = words >= 35 ? 8 : words >= 18 ? 7 : words >= 8 ? 5 : 3;

    const fallback = (): InterviewEvaluateOutput => ({
      score: heuristicScore,
      strengths: [
        words >= 18
          ? "Clear, structured explanation directly addressing the prompt."
          : "Good concise starting point.",
      ],
      improvements: [
        words >= 35
          ? "Mention one concrete metric, complexity bound, or real failure case to make the answer stand out."
          : "Expand with a concrete example from a project or DayOne ticket and explain why.",
      ],
      modelAnswerOutline:
        "1) Define the core concept clearly. 2) Give a real trade-off or failure mode. 3) Share a specific ticket or project example.",
      followUp:
        mode === "hr"
          ? "What would you do differently if you faced that challenge again?"
          : "How would you test edge cases for that approach?",
    });

    const result = await callGeminiJSON({
      taskKey: "interviewEvaluate",
      demoCacheSubKey: mode,
      systemPrompt: SYSTEM_PROMPTS.interviewEvaluate,
      userPrompt: `Mode: ${mode} | Role: ${role?.title ?? roleId}
Student: ${profile ? compactProfileSummary(profile) : "Intern"}
Completed tickets: ${completedTicketIds.join(", ") || "None"}
Question: ${question}
Student Answer: ${answer}`,
      schema: InterviewEvaluateOutputSchema,
      exampleId: resolvedExampleId,
      fallback,
    });

    if (result.demoBlocked) {
      return NextResponse.json(
        { error: result.errorMessage, demoMode: true },
        { status: 200 }
      );
    }

    // Ensure extremely short answers don't receive inflated demo-cache scores
    const finalEval: InterviewEvaluateOutput =
      words < 6
        ? {
            ...result.data,
            score: Math.min(4, result.data.score),
            improvements: [
              "Your answer is very short—aim for 2–4 sentences with an example.",
            ],
          }
        : result.data;

    const meta: AuditPayload = {
      usedFallback: result.usedFallback,
      source: result.source,
      model: result.model,
      auditInputs,
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json({ data: finalEval, meta });
  } catch {
    return NextResponse.json(
      { error: "Unable to evaluate interview answer right now." },
      { status: 500 }
    );
  }
}
