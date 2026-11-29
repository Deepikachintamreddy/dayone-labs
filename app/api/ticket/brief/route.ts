import { NextResponse } from "next/server";
import { z } from "zod";
import { callGeminiJSON, detectExampleId } from "@/lib/ai/client";
import { compactProfileSummary, SYSTEM_PROMPTS } from "@/lib/ai/prompts";
import { TicketBriefOutputSchema, type TicketBriefOutput } from "@/lib/ai/schemas";
import { TICKET_MAP } from "@/lib/data";
import { extractRequiredIdentifiers } from "@/lib/ai/identifiers";
import type { AuditPayload, StudentProfile } from "@/lib/types";

const RequestSchema = z.object({
  ticketId: z.string(),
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
  }).nullable().optional(),
  exampleId: z.string().nullable().optional(),
});

export async function POST(req: Request) {
  try {
    const json: unknown = await req.json();
    const parsed = RequestSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid brief request." }, { status: 400 });
    }

    const ticket = TICKET_MAP[parsed.data.ticketId];
    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
    }

    const profile = (parsed.data.profile ?? null) as StudentProfile | null;
    const requiredIdentifiers = extractRequiredIdentifiers(ticket);
    const resolvedExampleId = detectExampleId(profile, parsed.data.exampleId);

    const auditInputs: AuditPayload["auditInputs"] = [
      { label: "Ticket", value: `${ticket.id} (${ticket.title})` },
      { label: "Skills", value: ticket.skillIds.join(", ") },
      { label: "Preserved identifiers", value: requiredIdentifiers.join(", ") || "None" },
      ...(profile
        ? [{ label: "Background", value: `${profile.branch} (${profile.experienceLevel})` }]
        : []),
    ];

    const userPrompt = `
Ticket: ${ticket.id} — ${ticket.title} (Level ${ticket.level}, ${ticket.type})
Original context:
${ticket.context}

Required exact identifiers that MUST appear verbatim in your brief:
${requiredIdentifiers.join(", ") || "None"}

Student context:
${profile ? compactProfileSummary(profile) : "Guest intern"}
`.trim();

    const fallback = (): TicketBriefOutput => ({
      brief: ticket.context,
      whyRelevant: `Builds level-${ticket.level} confidence in ${ticket.skillIds.join(", ")}.`,
    });

    const result = await callGeminiJSON({
      taskKey: "ticketBrief",
      demoCacheSubKey: ticket.id,
      systemPrompt: SYSTEM_PROMPTS.ticketBrief,
      userPrompt,
      schema: TicketBriefOutputSchema,
      exampleId: resolvedExampleId,
      fallback,
    });

    if (result.demoBlocked) {
      return NextResponse.json(
        { error: result.errorMessage, demoMode: true },
        { status: 200 }
      );
    }

    // Code verification: every required identifier must still appear in the brief
    const missingId = requiredIdentifiers.find(
      (id) => !result.data.brief.includes(id)
    );

    const finalData: TicketBriefOutput =
      missingId || !result.data.brief.trim()
        ? {
            brief: ticket.context,
            whyRelevant: result.data.whyRelevant,
          }
        : result.data;

    const meta: AuditPayload = {
      usedFallback: result.usedFallback || Boolean(missingId),
      source: result.source,
      model: result.model,
      auditInputs: [
        ...auditInputs,
        ...(missingId
          ? [{ label: "Identifier guard", value: `Restored original brief (missing "${missingId}")` }]
          : []),
      ],
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json({ data: finalData, meta });
  } catch {
    return NextResponse.json(
      { error: "Unable to prepare ticket brief right now." },
      { status: 500 }
    );
  }
}
