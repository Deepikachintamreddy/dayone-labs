import { NextResponse } from "next/server";
import { z } from "zod";
import { callGeminiJSON, detectExampleId } from "@/lib/ai/client";
import { compactProfileSummary, SYSTEM_PROMPTS } from "@/lib/ai/prompts";
import { CodeReviewOutputSchema, type CodeReviewOutput } from "@/lib/ai/schemas";
import { TICKET_MAP } from "@/lib/data";
import { gradeTicket } from "@/lib/engine";
import type { AuditPayload, StudentProfile } from "@/lib/types";

const RequestSchema = z.object({
  ticketId: z.string(),
  code: z.string(),
  hintsUsed: z.number().int().min(0),
  passedTests: z.number().int().min(0),
  totalTests: z.number().int().min(0),
  testResults: z.array(
    z.object({
      name: z.string(),
      passed: z.boolean(),
      message: z.string(),
    })
  ),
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
        { error: "Invalid code review request." },
        { status: 400 }
      );
    }

    const ticket = TICKET_MAP[parsed.data.ticketId];
    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
    }

    const profile = (parsed.data.profile ?? null) as StudentProfile | null;
    const isWritten = ticket.type === "written" || ticket.type === "design";
    const engineScore = gradeTicket(
      { passed: parsed.data.passedTests, total: parsed.data.totalTests },
      parsed.data.hintsUsed
    );
    const allPassed =
      parsed.data.totalTests > 0 &&
      parsed.data.passedTests >= parsed.data.totalTests;

    const resolvedExampleId = detectExampleId(profile, parsed.data.exampleId);

    const auditInputs: AuditPayload["auditInputs"] = [
      { label: "Ticket", value: `${ticket.id} (${ticket.title})` },
      {
        label: "Tests passed",
        value: `${parsed.data.passedTests} / ${parsed.data.totalTests}`,
      },
      { label: "Hints used", value: `${parsed.data.hintsUsed}` },
      { label: "Engine score", value: `${engineScore}` },
    ];

    const numberedLines = parsed.data.code
      .split("\n")
      .slice(0, 60)
      .map((l, idx) => `${idx + 1}: ${l}`)
      .join("\n");

    const userPrompt = `
Ticket: ${ticket.id} — ${ticket.title} (${ticket.type})
Context: ${ticket.context}
${ticket.rubric ? `Rubric:\n- ${ticket.rubric.join("\n- ")}` : ""}
Deterministic test summary: ${parsed.data.passedTests}/${parsed.data.totalTests} passed (hintsUsed=${parsed.data.hintsUsed}, engineScore=${engineScore}).

Student submission (with line numbers):
${numberedLines}

Test output details:
${JSON.stringify(parsed.data.testResults.slice(0, 8))}

Student: ${profile ? compactProfileSummary(profile) : "Intern"}
For coding tickets, verdict MUST be "${allPassed ? "approved" : "changes_requested"}".
`.trim();

    const fallback = (): CodeReviewOutput => ({
      verdict: allPassed ? "approved" : "changes_requested",
      score: engineScore,
      summary: allPassed
        ? `Clean solution on ${ticket.id} — all ${parsed.data.totalTests} checks passed!`
        : `${parsed.data.passedTests}/${parsed.data.totalTests} checks passed. Review the failing checks below and tighten edge cases.`,
      goodThings: [
        allPassed
          ? "Passed every automated verification check."
          : "Solid start on the core structure.",
      ],
      improvements: allPassed
        ? []
        : [
            {
              line: 1,
              comment:
                parsed.data.testResults.find((r) => !r.passed)?.message ??
                "Check edge cases and requirement details.",
            },
          ],
      conceptToRevise: allPassed ? null : ticket.conceptTags[0] ?? null,
    });

    const result = await callGeminiJSON({
      taskKey: "codeReview",
      demoCacheSubKey: ticket.id,
      systemPrompt: SYSTEM_PROMPTS.codeReview,
      userPrompt,
      schema: CodeReviewOutputSchema,
      exampleId: resolvedExampleId,
      fallback,
    });

    if (result.demoBlocked) {
      return NextResponse.json(
        { error: result.errorMessage, demoMode: true },
        { status: 200 }
      );
    }

    // Hybrid rule: code owns test pass/fail verdict & deterministic score for code tickets
    const finalReview: CodeReviewOutput = isWritten
      ? {
          ...result.data,
          score: Math.round(
            Math.max(0, Math.min(1, (result.data.score + engineScore) / 2)) * 100
          ) / 100,
        }
      : {
          ...result.data,
          verdict: allPassed ? "approved" : "changes_requested",
          score: engineScore,
          ...(result.source === "demo-cache" && !allPassed
            ? {
                summary: `${parsed.data.passedTests}/${parsed.data.totalTests} checks passed. Fix the failing checks below and submit again.`,
                improvements: [
                  {
                    line: 1,
                    comment:
                      parsed.data.testResults.find((r) => !r.passed)?.message ??
                      "Check edge cases in your implementation.",
                  },
                ],
              }
            : {}),
        };

    const meta: AuditPayload = {
      usedFallback: result.usedFallback,
      source: result.source,
      model: result.model,
      auditInputs,
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json({ data: finalReview, meta });
  } catch {
    return NextResponse.json(
      { error: "Unable to complete code review right now." },
      { status: 500 }
    );
  }
}
