import { NextResponse } from "next/server";
import { z } from "zod";
import { callGeminiJSON, detectExampleId } from "@/lib/ai/client";
import { compactProfileSummary, SYSTEM_PROMPTS } from "@/lib/ai/prompts";
import { RiyaChatOutputSchema, type RiyaChatOutput } from "@/lib/ai/schemas";
import { ROLE_MAP } from "@/lib/data";
import type { AuditPayload, StudentProfile } from "@/lib/types";

const RequestSchema = z.object({
  message: z.string().min(1),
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
  readiness: z.number(),
  verifiedSkills: z.array(z.string()),
  sprintSummary: z.string(),
  exampleId: z.string().nullable().optional(),
});

export async function POST(req: Request) {
  try {
    const json: unknown = await req.json();
    const parsed = RequestSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a question for Riya." },
        { status: 400 }
      );
    }

    const profile = parsed.data.profile as StudentProfile;
    const { message, readiness, verifiedSkills, sprintSummary } = parsed.data;
    const role = ROLE_MAP[profile.goalRoleId];
    const resolvedExampleId = detectExampleId(profile, parsed.data.exampleId);

    const lower = message.toLowerCase();
    const cacheKey = lower.includes("internship")
      ? "internships"
      : lower.includes("behind") || lower.includes("cut")
      ? "behind"
      : lower.includes("overfitting")
      ? "overfitting"
      : lower.includes("compan")
      ? "companies"
      : "_default";

    const auditInputs: AuditPayload["auditInputs"] = [
      { label: "Target role", value: role?.title ?? "Exploring" },
      { label: "Verified readiness", value: `${readiness}%` },
      { label: "Verified skills", value: verifiedSkills.join(", ") || "None yet" },
      { label: "Sprint status", value: sprintSummary },
    ];

    const fallback = (): RiyaChatOutput => {
      if (cacheKey === "overfitting") {
        return {
          reply:
            "Overfitting happens when a model memorizes noise in your training rows instead of learning patterns that generalize to unseen validation data. Watch for high training accuracy with poor validation accuracy, and fix it with train/validation splits, limiting model complexity, or regularization.",
          suggestedFollowUps: [
            "How do I spot data leakage?",
            "Am I ready for internships?",
          ],
        };
      }
      if (cacheKey === "companies") {
        return {
          reply: `In India, ${role?.title ?? "entry-level tech"} roles are hired across product startups, SaaS companies, fintechs, and global engineering centers (titles like ${(role?.entryTitlesIndia ?? ["Junior Engineer", "Intern"]).join(", ")}). Focus on verified tickets and 1–2 solid GitHub projects rather than chasing openings blindly—I won't invent specific live job listings.`,
          suggestedFollowUps: [
            "Am I ready for internships?",
            "What project should I build first?",
          ],
        };
      }
      if (cacheKey === "behind") {
        return {
          reply: `At ${profile.hoursPerWeek}h/week (${sprintSummary}), protect your highest-priority gap tickets and pause stretch reading first. Head to #standup and update your available hours—Meera will rebalance your sprint cleanly without breaking your streak.`,
          suggestedFollowUps: [
            "Open #standup to replan",
            "Am I ready for internships?",
          ],
        };
      }
      return {
        reply: `Right now your verified Hire Readiness for ${role?.title ?? "your target path"} is ${readiness}% with ${verifiedSkills.length} verified skill(s). Reaching 30%+ (Junior tier) with 5 passed tickets and 1 approved project puts you in a strong spot to apply confidently for internships!`,
        suggestedFollowUps: [
          "I'm behind, what should I cut?",
          "Which companies hire for my role in India?",
        ],
      };
    };

    const result = await callGeminiJSON({
      taskKey: "riyaChat",
      demoCacheSubKey: cacheKey,
      systemPrompt: SYSTEM_PROMPTS.riyaChat,
      userPrompt: `Student: ${compactProfileSummary(profile)}
Verified Hire Readiness: ${readiness}%
Verified skills: ${verifiedSkills.join(", ") || "None yet"}
Sprint progress: ${sprintSummary}
Question: ${message}`,
      schema: RiyaChatOutputSchema,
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
      { error: "Unable to reach Riya right now." },
      { status: 500 }
    );
  }
}
