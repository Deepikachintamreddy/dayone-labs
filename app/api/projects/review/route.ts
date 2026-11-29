import { NextResponse } from "next/server";
import { z } from "zod";
import { callGeminiJSON, detectExampleId } from "@/lib/ai/client";
import { SYSTEM_PROMPTS } from "@/lib/ai/prompts";
import { ProjectReviewOutputSchema, type ProjectReviewOutput } from "@/lib/ai/schemas";
import { fetchPublicGithubRepo } from "@/lib/github";
import type { AuditPayload } from "@/lib/types";

const RequestSchema = z.object({
  project: z.object({
    projectId: z.string(),
    title: z.string(),
    acceptanceCriteria: z.array(z.string()),
  }),
  repoUrl: z.string().url(),
  description: z.string().min(15),
  factsBuilt: z.array(z.string()).default([]),
  profile: z
    .object({
      id: z.string(),
      name: z.string(),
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
        { error: "Provide a valid public GitHub URL and at least 15 characters describing what you built." },
        { status: 400 }
      );
    }

    const { project, repoUrl, description, factsBuilt } = parsed.data;
    const resolvedExampleId = detectExampleId(
      parsed.data.profile ?? null,
      parsed.data.exampleId
    );

    const github = await fetchPublicGithubRepo(repoUrl);
    const words = description.trim().split(/\s+/).filter(Boolean).length;
    const isSolid = words >= 12 || github.fetched;

    const auditInputs: AuditPayload["auditInputs"] = [
      { label: "Project", value: project.title },
      { label: "Repo URL", value: repoUrl },
      {
        label: "GitHub README fetch",
        value: github.fetched
          ? `Fetched (${github.topFiles?.length ?? 0} root files)`
          : github.note ?? "Not fetched",
      },
      { label: "Acceptance criteria count", value: `${project.acceptanceCriteria.length}` },
    ];

    const groundedBullets =
      factsBuilt.filter((f) => f.trim()).length > 0
        ? factsBuilt
            .filter((f) => f.trim())
            .slice(0, 2)
            .map((f) => `Built ${project.title}: ${f.trim()}`)
        : [
            `Built ${project.title} (${repoUrl}) meeting ${project.acceptanceCriteria.length} acceptance criteria.`,
            `Verified core functionality and edge cases documented in repository README.`,
          ];

    const fallback = (): ProjectReviewOutput => ({
      verdict: isSolid ? "approved" : "changes_requested",
      metCriteria: isSolid ? project.acceptanceCriteria : project.acceptanceCriteria.slice(0, 1),
      missingCriteria: isSolid ? [] : project.acceptanceCriteria.slice(1),
      nextImprovement: isSolid
        ? "Add a short architecture diagram or sample test output screenshot in your README."
        : "Expand your description to explain how you tested each acceptance criterion.",
      resumeBullets: isSolid ? groundedBullets : undefined,
    });

    const result = await callGeminiJSON({
      taskKey: "projectReview",
      demoCacheSubKey: project.projectId,
      systemPrompt: SYSTEM_PROMPTS.projectReview,
      userPrompt: `Project: ${project.title}
Acceptance Criteria:
- ${project.acceptanceCriteria.join("\n- ")}
Repo URL: ${repoUrl}
Student Description: ${description}
Student's 3 facts (never invent numbers beyond these): ${factsBuilt.join(" | ") || "None provided"}
${github.fetched ? `GitHub README excerpt:\n${github.readmeExcerpt ?? ""}\nTop files: ${github.topFiles?.join(", ") ?? ""}` : ""}`,
      schema: ProjectReviewOutputSchema,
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

    return NextResponse.json({
      data: result.data,
      githubSummary: github,
      meta,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to review project submission right now." },
      { status: 500 }
    );
  }
}
