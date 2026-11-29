import { z } from "zod";

export const WelcomeOutputSchema = z.object({
  messages: z
    .array(
      z.object({
        persona: z.enum(["meera", "riya", "arjun"]),
        text: z.string().min(10),
      })
    )
    .min(3)
    .max(4),
});

export const TicketBriefOutputSchema = z.object({
  brief: z.string().min(15),
  whyRelevant: z.string().min(5),
});

export const MentorHintOutputSchema = z.object({
  hint: z.string().min(10),
  guidingQuestion: z.string().min(8),
  conceptTag: z.string().min(2),
});

export const CodeReviewOutputSchema = z.object({
  verdict: z.enum(["approved", "changes_requested"]),
  score: z.number().min(0).max(1),
  summary: z.string().min(10),
  goodThings: z.array(z.string()).min(1),
  improvements: z.array(
    z.object({
      line: z.number().int().min(1).optional(),
      comment: z.string().min(5),
    })
  ),
  conceptToRevise: z.string().nullable(),
});

export const CareerMatchOutputSchema = z.object({
  recommendedRoleIds: z.array(z.string()).min(1).max(2),
  whyYou: z.string().min(20),
  suggestedNextStep: z.string().min(10),
  recommendedSkillIds: z.array(z.string()).min(1),
  suggestedAction: z.string().min(15),
});

export const PerformanceReviewOutputSchema = z.object({
  summary: z.string().min(15),
  existingSkillsLabel: z.string().min(3),
  skillsToDevelop: z.array(z.string()).min(1),
  identifiedGap: z.string().min(10),
  recommendedNextStep: z.string().min(10),
  encouragement: z.string().min(10),
});

export const ProofCheckQuestionsSchema = z.object({
  questions: z
    .array(
      z.object({
        id: z.string().min(1),
        kind: z.enum(["conceptual", "applied"]),
        prompt: z.string().min(10),
      })
    )
    .length(2),
});

export const ProofCheckGradeSchema = z.object({
  results: z
    .array(
      z.object({
        id: z.string().min(1),
        score: z.number().min(0).max(10),
        feedback: z.string().min(5),
      })
    )
    .length(2),
  averageScore: z.number().min(0).max(10),
  passed: z.boolean(),
});

export const SprintItemAiSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(["ticket", "learn", "project"]),
  refId: z.string().min(1),
  skillId: z.string().optional(),
  title: z.string().min(3),
  hours: z.number().positive(),
  doneWhen: z.string().min(5),
});

export const SprintPlanOutputSchema = z.object({
  sprints: z
    .array(
      z.object({
        sprint: z.number().int().min(1),
        goal: z.string().min(5),
        items: z.array(SprintItemAiSchema),
        demoDay: z.string().min(5),
      })
    )
    .min(1),
});

export const SprintReplanOutputSchema = z.object({
  sprints: SprintPlanOutputSchema.shape.sprints,
  changelog: z.array(
    z.object({
      change: z.string().min(5),
      reason: z.string().min(5),
    })
  ),
});

export const StandupOutputSchema = z.object({
  reply: z.string().min(10),
  action: z.enum(["none", "hint", "replan", "celebrate"]),
  replanReason: z.string().nullable(),
  arjunHint: z.string().nullable(),
});

export const KudosOutputSchema = z.object({
  message: z.string().min(10),
});

export const ProjectAssignOutputSchema = z.object({
  projects: z
    .array(
      z.object({
        projectId: z.string().min(1),
        slot: z.enum(["confidence", "gap_closer", "stretch"]),
        title: z.string().min(3),
        whyForYou: z.string().min(10),
        skillsCovered: z.array(z.string()).min(1),
        gapsClosed: z.array(z.string()),
        steps: z.array(z.string()).min(5).max(7),
        acceptanceCriteria: z.array(z.string()).min(2),
        estimatedHours: z.number().positive(),
      })
    )
    .length(3),
});

export const ProjectReviewOutputSchema = z.object({
  verdict: z.enum(["approved", "changes_requested"]),
  metCriteria: z.array(z.string()),
  missingCriteria: z.array(z.string()),
  nextImprovement: z.string().min(5),
  resumeBullets: z.array(z.string()).optional(),
});

export const InterviewEvaluateOutputSchema = z.object({
  score: z.number().min(0).max(10),
  strengths: z.array(z.string()).min(1),
  improvements: z.array(z.string()).min(1),
  modelAnswerOutline: z.string().min(10),
  followUp: z.string().nullable(),
});

export const RiyaChatOutputSchema = z.object({
  reply: z.string().min(10),
  suggestedFollowUps: z.array(z.string()).max(3),
});

export const JdAnalyzeOutputSchema = z.object({
  roleTitle: z.string().min(2),
  matchedRoleId: z.string().nullable(),
  seniority: z.string().min(2),
  requiredSkillIds: z.array(z.string()),
  unmatchedTerms: z.array(z.string()),
  responsibilities: z.array(z.string()),
});

export type WelcomeOutput = z.infer<typeof WelcomeOutputSchema>;
export type TicketBriefOutput = z.infer<typeof TicketBriefOutputSchema>;
export type MentorHintOutput = z.infer<typeof MentorHintOutputSchema>;
export type CodeReviewOutput = z.infer<typeof CodeReviewOutputSchema>;
export type CareerMatchOutput = z.infer<typeof CareerMatchOutputSchema>;
export type PerformanceReviewOutput = z.infer<typeof PerformanceReviewOutputSchema>;
export type ProofCheckQuestionsOutput = z.infer<typeof ProofCheckQuestionsSchema>;
export type ProofCheckGradeOutput = z.infer<typeof ProofCheckGradeSchema>;
export type SprintPlanOutput = z.infer<typeof SprintPlanOutputSchema>;
export type SprintReplanOutput = z.infer<typeof SprintReplanOutputSchema>;
export type StandupOutput = z.infer<typeof StandupOutputSchema>;
export type KudosOutput = z.infer<typeof KudosOutputSchema>;
export type ProjectAssignOutput = z.infer<typeof ProjectAssignOutputSchema>;
export type ProjectReviewOutput = z.infer<typeof ProjectReviewOutputSchema>;
export type InterviewEvaluateOutput = z.infer<typeof InterviewEvaluateOutputSchema>;
export type RiyaChatOutput = z.infer<typeof RiyaChatOutputSchema>;
export type JdAnalyzeOutput = z.infer<typeof JdAnalyzeOutputSchema>;
