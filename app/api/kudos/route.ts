import { NextResponse } from "next/server";
import { z } from "zod";
import { callGeminiJSON, detectExampleId } from "@/lib/ai/client";
import { SYSTEM_PROMPTS } from "@/lib/ai/prompts";
import { KudosOutputSchema, type KudosOutput } from "@/lib/ai/schemas";
import type { AuditPayload } from "@/lib/types";

const RequestSchema = z.object({
  eventType: z.enum(["ticket_passed", "demo_day", "project_approved", "promotion"]),
  facts: z.object({
    studentName: z.string(),
    ticketId: z.string().optional(),
    passedTests: z.number().optional(),
    totalTests: z.number().optional(),
    skillName: z.string().optional(),
    oldLevel: z.number().optional(),
    newLevel: z.number().optional(),
    streakDays: z.number().optional(),
    newTitle: z.string().optional(),
    sprintNumber: z.number().optional(),
  }),
  profileId: z.string().optional(),
  exampleId: z.string().nullable().optional(),
});

export async function POST(req: Request) {
  try {
    const json: unknown = await req.json();
    const parsed = RequestSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid kudos request." }, { status: 400 });
    }

    const { eventType, facts } = parsed.data;
    const resolvedExampleId = detectExampleId(
      { id: parsed.data.profileId, name: facts.studentName },
      parsed.data.exampleId
    );

    const auditInputs: AuditPayload["auditInputs"] = [
      { label: "Event", value: eventType },
      ...(facts.ticketId ? [{ label: "Ticket", value: facts.ticketId }] : []),
      ...(facts.passedTests !== undefined
        ? [{ label: "Tests", value: `${facts.passedTests}/${facts.totalTests}` }]
        : []),
      ...(facts.skillName
        ? [{ label: "Skill", value: `${facts.skillName} (L${facts.oldLevel ?? 0} -> L${facts.newLevel ?? 1})` }]
        : []),
      ...(facts.newTitle ? [{ label: "New title", value: facts.newTitle }] : []),
    ];

    const fallback = (): KudosOutput => {
      if (eventType === "ticket_passed" && facts.ticketId) {
        return {
          message: `Nice shipping ${facts.ticketId} with ${facts.passedTests ?? 1}/${facts.totalTests ?? 1} tests passing! ${facts.skillName ? `${facts.skillName} just moved to level ${facts.newLevel ?? 1}.` : ""}`.trim(),
        };
      }
      if (eventType === "demo_day") {
        return {
          message: `Sprint ${facts.sprintNumber ?? 1} Demo Day shipped! ${facts.streakDays ? `That puts your streak at ${facts.streakDays} day(s).` : ""}`.trim(),
        };
      }
      if (eventType === "promotion") {
        return {
          message: `Huge milestone, ${facts.studentName}! You earned promotion to ${facts.newTitle ?? "Junior"} through verified proof.`,
        };
      }
      return {
        message: `Project approved, ${facts.studentName}! Real deliverables like this prove your engineering readiness.`,
      };
    };

    const result = await callGeminiJSON({
      taskKey: "kudos",
      demoCacheSubKey: eventType,
      systemPrompt: SYSTEM_PROMPTS.kudos,
      userPrompt: `Event: ${eventType}\nFacts:\n${JSON.stringify(facts)}\nWrite one warm kudos message under 30 words citing exact numbers/IDs.`,
      schema: KudosOutputSchema,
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
      { error: "Unable to post kudos right now." },
      { status: 500 }
    );
  }
}
