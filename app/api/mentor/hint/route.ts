import { NextResponse } from "next/server";
import { z } from "zod";
import { callGeminiJSON, detectExampleId } from "@/lib/ai/client";
import { compactProfileSummary, SYSTEM_PROMPTS } from "@/lib/ai/prompts";
import { MentorHintOutputSchema, type MentorHintOutput } from "@/lib/ai/schemas";
import { TICKET_MAP } from "@/lib/data";
import type { AuditPayload, StudentProfile } from "@/lib/types";

const RequestSchema = z.object({
  ticketId: z.string(),
  code: z.string(),
  hintsUsed: z.number().int().min(0),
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
      return NextResponse.json({ error: "Invalid hint request." }, { status: 400 });
    }

    const ticket = TICKET_MAP[parsed.data.ticketId];
    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
    }

    const profile = (parsed.data.profile ?? null) as StudentProfile | null;
    const failing = parsed.data.testResults.filter((r) => !r.passed);
    const resolvedExampleId = detectExampleId(profile, parsed.data.exampleId);

    const auditInputs: AuditPayload["auditInputs"] = [
      { label: "Ticket", value: `${ticket.id} (${ticket.title})` },
      { label: "Hints already used", value: `${parsed.data.hintsUsed}` },
      {
        label: "Failing checks",
        value:
          failing.length > 0
            ? failing.map((f) => `${f.name}: ${f.message}`).slice(0, 3).join("; ")
            : "None run yet",
      },
    ];

    const userPrompt = `
Ticket: ${ticket.id} — ${ticket.title} (${ticket.type})
Requirement: ${ticket.context}
Concept tags: ${ticket.conceptTags.join(", ")}
Hints used so far: ${parsed.data.hintsUsed} (do NOT give full code solution if < 3)

Student's current code/answer:
${parsed.data.code.slice(0, 2000)}

Test results:
${JSON.stringify(parsed.data.testResults.slice(0, 6))}

Student: ${profile ? compactProfileSummary(profile) : "Intern"}
`.trim();

    const fallback = (): MentorHintOutput => ({
      hint:
        failing.length > 0
          ? `Look closely at "${failing[0]!.name}" (${failing[0]!.message}). Check how your solution handles edge cases like empty inputs or boundary values.`
          : `Break the requirement into 2 small steps first, then run tests to see which assertion fails.`,
      guidingQuestion: `What does your code return when tested against ${ticket.conceptTags[0] ?? "the smallest edge case"}?`,
      conceptTag: ticket.conceptTags[0] ?? ticket.skillIds[0] ?? "problem-solving",
    });

    const result = await callGeminiJSON({
      taskKey: "mentorHint",
      demoCacheSubKey: ticket.id,
      systemPrompt: SYSTEM_PROMPTS.mentorHint,
      userPrompt,
      schema: MentorHintOutputSchema,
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
      { error: "Unable to get Arjun's hint right now." },
      { status: 500 }
    );
  }
}
