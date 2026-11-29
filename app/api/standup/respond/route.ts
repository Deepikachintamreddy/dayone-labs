import { NextResponse } from "next/server";
import { z } from "zod";
import { callGeminiJSON, detectExampleId } from "@/lib/ai/client";
import { compactProfileSummary, SYSTEM_PROMPTS } from "@/lib/ai/prompts";
import { StandupOutputSchema, type StandupOutput } from "@/lib/ai/schemas";
import { TICKETS } from "@/lib/data";
import type { AuditPayload, StudentProfile } from "@/lib/types";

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
  yesterday: z.string(),
  today: z.string(),
  blockers: z.string(),
  hoursThisWeek: z.number().min(2).max(40),
  itemsBehind: z.number().int().min(0).default(0),
  activeTicketIds: z.array(z.string()).default([]),
  exampleId: z.string().nullable().optional(),
});

function findBlockedTicket(blockers: string, activeTicketIds: string[]) {
  const lower = blockers.toLowerCase();
  const explicit = TICKETS.find((t) => lower.includes(t.id.toLowerCase()));
  if (explicit) return explicit;

  if (lower.includes("sql") && lower.includes("join")) {
    return TICKETS.find((t) => t.id === "DL-207") ?? TICKETS.find((t) => t.type === "sql");
  }
  if (lower.includes("sql")) {
    return TICKETS.find((t) => t.type === "sql");
  }
  if (lower.includes("python")) {
    return TICKETS.find((t) => t.type === "python");
  }
  if (lower.includes("html") || lower.includes("css")) {
    return TICKETS.find((t) => t.type === "html");
  }
  if (lower.includes("js") || lower.includes("javascript")) {
    return TICKETS.find((t) => t.type === "javascript");
  }
  if (activeTicketIds.length > 0 && (lower.includes("stuck") || lower.includes("ticket"))) {
    return TICKETS.find((t) => t.id === activeTicketIds[0]);
  }
  return undefined;
}

export async function POST(req: Request) {
  try {
    const json: unknown = await req.json();
    const parsed = RequestSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid standup payload." },
        { status: 400 }
      );
    }

    const profile = parsed.data.profile as StudentProfile;
    const { yesterday, today, blockers, hoursThisWeek, itemsBehind, activeTicketIds } =
      parsed.data;

    const lowerBlocker = `${blockers} ${today} ${yesterday}`.toLowerCase();
    const hoursChanged = hoursThisWeek !== profile.hoursPerWeek;
    const examMentioned =
      lowerBlocker.includes("exam") ||
      lowerBlocker.includes("quiz") ||
      lowerBlocker.includes("test week") ||
      lowerBlocker.includes("sick");
    const shouldReplan = hoursChanged || examMentioned || itemsBehind >= 2;
    const blockedTicket = findBlockedTicket(blockers, activeTicketIds);
    const resolvedExampleId = detectExampleId(profile, parsed.data.exampleId);

    const auditInputs: AuditPayload["auditInputs"] = [
      { label: "Planned hours/week", value: `${profile.hoursPerWeek}h` },
      { label: "Available this week", value: `${hoursThisWeek}h` },
      { label: "Items behind", value: `${itemsBehind}` },
      {
        label: "Detected ticket blocker",
        value: blockedTicket ? `${blockedTicket.id} (${blockedTicket.title})` : "None",
      },
      {
        label: "Replan triggered",
        value: shouldReplan
          ? hoursChanged
            ? `Hours changed (${profile.hoursPerWeek}h -> ${hoursThisWeek}h)`
            : examMentioned
            ? "Exam / schedule constraint"
            : "2+ items behind"
          : "No",
      },
    ];

    const fallbackHint = blockedTicket
      ? blockedTicket.type === "sql"
        ? `Arjun's hint on ${blockedTicket.id}: Start by joining the two tables on their foreign key, filter status in WHERE, and check whether you need HAVING after GROUP BY.`
        : `Arjun's hint on ${blockedTicket.id}: Test the smallest edge case first (empty input or boundary values) and inspect the first failing check.`
      : null;

    const fallback = (): StandupOutput => ({
      reply: shouldReplan
        ? `Thanks for the heads-up, ${profile.name}! Exams and busy weeks happen—I've adjusted your upcoming sprint to fit ${hoursThisWeek} hours cleanly without any penalty.`
        : `Great update, ${profile.name}! Keep focusing on "${today || "your active sprint item"}" and ping us anytime you hit a blocker.`,
      action: shouldReplan ? "replan" : blockedTicket ? "hint" : "none",
      replanReason: shouldReplan
        ? examMentioned
          ? `Exam week pace adjusted to ${hoursThisWeek}h/week`
          : `Weekly availability updated to ${hoursThisWeek}h/week`
        : null,
      arjunHint: fallbackHint,
    });

    const userPrompt = `
Student: ${compactProfileSummary(profile)}
Yesterday: ${yesterday}
Today: ${today}
Blockers: ${blockers}
Hours available this week: ${hoursThisWeek} (was ${profile.hoursPerWeek})
Items behind: ${itemsBehind}
${blockedTicket ? `Blocked ticket matched: ${blockedTicket.id} — ${blockedTicket.title}\n${blockedTicket.context}` : ""}

Respond as Meera. ${shouldReplan ? `Set action="replan" and explain replanReason clearly.` : ""}
${blockedTicket ? `Provide a Socratic arjunHint (question or pointer, not full code) for ${blockedTicket.id}.` : ""}
`.trim();

    const result = await callGeminiJSON({
      taskKey: "standup",
      systemPrompt: SYSTEM_PROMPTS.standup,
      userPrompt,
      schema: StandupOutputSchema,
      exampleId: resolvedExampleId,
      fallback,
    });

    if (result.demoBlocked) {
      return NextResponse.json(
        { error: result.errorMessage, demoMode: true },
        { status: 200 }
      );
    }

    // Hybrid rule: engine triggers replan & blocker hint reliably
    const finalData: StandupOutput = {
      ...result.data,
      action: shouldReplan
        ? "replan"
        : blockedTicket && result.data.action === "none"
        ? "hint"
        : result.data.action,
      replanReason:
        shouldReplan && !result.data.replanReason
          ? `Adjusted weekly capacity to ${hoursThisWeek}h`
          : result.data.replanReason,
      arjunHint:
        blockedTicket && !result.data.arjunHint
          ? fallbackHint
          : result.data.arjunHint,
    };

    const meta: AuditPayload = {
      usedFallback: result.usedFallback,
      source: result.source,
      model: result.model,
      auditInputs,
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json({
      data: finalData,
      blockedTicketId: blockedTicket?.id ?? null,
      meta,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to process standup right now." },
      { status: 500 }
    );
  }
}
