import { NextResponse } from "next/server";
import { z } from "zod";
import { callGeminiJSON, detectExampleId } from "@/lib/ai/client";
import { compactProfileSummary, SYSTEM_PROMPTS } from "@/lib/ai/prompts";
import { WelcomeOutputSchema, type WelcomeOutput } from "@/lib/ai/schemas";
import { ROLE_MAP } from "@/lib/data";
import type { AuditPayload, StudentProfile } from "@/lib/types";

const RequestSchema = z.object({
  profile: z.object({
    id: z.string(),
    name: z.string(),
    degree: z.string(),
    branch: z.string(),
    year: z.string(),
    college: z.string().optional(),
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
  exampleId: z.string().nullable().optional(),
});

export async function POST(req: Request) {
  try {
    const json: unknown = await req.json();
    const parsed = RequestSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid onboarding profile payload." },
        { status: 400 }
      );
    }

    const profile = parsed.data.profile as StudentProfile;
    const goalTitle =
      profile.goalRoleId === "not_sure"
        ? "Not sure yet"
        : ROLE_MAP[profile.goalRoleId]?.title ?? profile.goalRoleId;

    const interestsReadable =
      profile.interestTags
        .map((t) => (t === "ai" ? "AI" : t.replace(/_/g, " ")))
        .join(", ") || "exploring tech";

    const knownSkills = Object.entries(profile.selfRatings)
      .filter(([, v]) => v > 0)
      .map(([k, v]) => `${k} (${v}/5)`)
      .join(", ");

    const auditInputs: AuditPayload["auditInputs"] = [
      { label: "Student", value: `${profile.name} (${profile.degree} ${profile.branch}, ${profile.year})` },
      { label: "Interests", value: interestsReadable },
      { label: "Self-rated skills", value: knownSkills || "None selected yet" },
      { label: "Career goal", value: goalTitle },
      { label: "Weekly commitment", value: `${profile.hoursPerWeek}h/week for ${profile.targetWeeks} weeks` },
    ];

    const userPrompt = `
Student onboarding profile:
${compactProfileSummary(profile)}
Readable Goal: ${goalTitle}

Write 3 welcoming Slack messages from Meera, Riya, and Arjun (in that exact order).
- Meera welcomes them to DayOne Labs, mentions their ${profile.branch} background and ${profile.hoursPerWeek}h/week schedule, and points to Rotation Week or Performance Review.
- Riya greets them, connects their interest in ${interestsReadable} to ${goalTitle}, and encourages them.
- Arjun welcomes them to engineering tickets and promises crisp Socratic feedback on their first ticket.
`.trim();

    const fallback = (): WelcomeOutput => ({
      messages: [
        {
          persona: "meera",
          text: `Welcome to DayOne Labs, ${profile.name}! Great to have a ${profile.branch} ${profile.year} student joining us with ${profile.hoursPerWeek}h/week over ${profile.targetWeeks} weeks. Let's get your workspace moving!`,
        },
        {
          persona: "riya",
          text: `Hey ${profile.name}! I noticed your interest in ${interestsReadable} and your goal (${goalTitle}). Whether you want to explore teams in Rotation Week or jump straight into your review, I'm here to help.`,
        },
        {
          persona: "arjun",
          text: `Welcome aboard, ${profile.name}. Once you open your first ticket, I'll run your tests with you and share Socratic hints whenever you hit a tricky edge case.`,
        },
      ],
    });

    const resolvedExampleId = detectExampleId(profile, parsed.data.exampleId);

    const result = await callGeminiJSON({
      taskKey: "welcome",
      systemPrompt: SYSTEM_PROMPTS.welcome,
      userPrompt,
      schema: WelcomeOutputSchema,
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
      { error: "Unable to generate welcome messages right now." },
      { status: 500 }
    );
  }
}
