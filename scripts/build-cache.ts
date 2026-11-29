import fs from "node:fs";
import path from "node:path";
import { EXAMPLES, ROLE_MAP, ROLES, SKILL_MAP, TICKET_MAP, TICKETS } from "../lib/data";
import { callGeminiJSON } from "../lib/ai/client";
import { compactProfileSummary, SYSTEM_PROMPTS } from "../lib/ai/prompts";
import {
  CareerMatchOutputSchema,
  CodeReviewOutputSchema,
  MentorHintOutputSchema,
  PerformanceReviewOutputSchema,
  ProofCheckGradeSchema,
  ProofCheckQuestionsSchema,
  SprintPlanOutputSchema,
  SprintReplanOutputSchema,
  StandupOutputSchema,
  TicketBriefOutputSchema,
  WelcomeOutputSchema,
} from "../lib/ai/schemas";
import {
  buildCandidateIdsForRole,
  hydrateSprintsFromAi,
} from "../lib/ai/sprintHelpers";
import { computeRotationScores, gaps, hireReadiness, planSprints, skillLevels } from "../lib/engine";
import type { StudentProfile, Ticket } from "../lib/types";

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key] && val) {
      process.env[key] = val;
    }
  }
}

const KEY_TICKETS_BY_EXAMPLE: Record<string, string[]> = {
  example_1: ["DL-101", "DL-102", "DL-108", "DL-207"],
  example_2: ["DL-113", "DL-115", "DL-117", "DL-118", "DL-120"],
  example_3: ["DL-101", "DL-103", "DL-105", "DL-109"],
};

async function generateOrSeedWelcome(
  profile: StudentProfile,
  hasKey: boolean
) {
  const goalTitle =
    profile.goalRoleId === "not_sure"
      ? "Not sure yet"
      : ROLE_MAP[profile.goalRoleId]?.title ?? profile.goalRoleId;
  const interests = profile.interestTags
    .map((t) => (t === "ai" ? "AI" : t.replace(/_/g, " ")))
    .join(", ");

  const seeded = () => ({
    messages: [
      {
        persona: "meera" as const,
        text: `Welcome to DayOne Labs, ${profile.name}! Excited to have a ${profile.branch} (${profile.year}) student joining with ${profile.hoursPerWeek}h/week across ${profile.targetWeeks} weeks.`,
      },
      {
        persona: "riya" as const,
        text: `Hi ${profile.name}! Given your interest in ${interests} and current goal (${goalTitle}), I'll help connect your ticket evidence to real career paths.`,
      },
      {
        persona: "arjun" as const,
        text: `Welcome aboard, ${profile.name}! Pick up your first ticket whenever you're ready—run the live tests and ping me if you want a Socratic hint.`,
      },
    ],
  });

  if (!hasKey) return seeded();

  const res = await callGeminiJSON({
    taskKey: "welcome",
    systemPrompt: SYSTEM_PROMPTS.welcome,
    userPrompt: `Student profile:\n${compactProfileSummary(profile)}\nGoal: ${goalTitle}\nWrite 3 personalized welcome messages from meera, riya, and arjun.`,
    schema: WelcomeOutputSchema,
    fallback: seeded,
  });
  return res.data;
}

async function generateOrSeedTicketData(
  profile: StudentProfile,
  ticket: Ticket,
  hasKey: boolean
) {
  const briefFallback = () => ({
    brief: ticket.context,
    whyRelevant: `Builds level-${ticket.level} skill in ${ticket.skillIds.join(", ")} for your ${profile.branch} journey.`,
  });

  const hintFallback = () => ({
    hint: `Check the exact function/query contract in ${ticket.id} and test empty or boundary inputs first.`,
    guidingQuestion: `What does your code output on the smallest valid input for ${ticket.conceptTags[0] ?? ticket.title}?`,
    conceptTag: ticket.conceptTags[0] ?? ticket.skillIds[0] ?? "problem-solving",
  });

  const reviewFallback = () => ({
    verdict: "approved" as const,
    score: 1.0,
    summary: `Nice work on ${ticket.id}! Every automated test passed cleanly with clear logic.`,
    goodThings: [
      "All verification checks pass cleanly.",
      `Good grasp of ${ticket.conceptTags.slice(0, 2).join(" and ")}.`,
    ],
    improvements: [],
    conceptToRevise: null,
  });

  if (!hasKey) {
    return {
      brief: briefFallback(),
      hint: hintFallback(),
      review: reviewFallback(),
    };
  }

  const briefRes = await callGeminiJSON({
    taskKey: "ticketBrief",
    systemPrompt: SYSTEM_PROMPTS.ticketBrief,
    userPrompt: `Ticket ${ticket.id} (${ticket.title}):\n${ticket.context}\nStudent: ${compactProfileSummary(profile)}`,
    schema: TicketBriefOutputSchema,
    fallback: briefFallback,
  });

  const hintRes = await callGeminiJSON({
    taskKey: "mentorHint",
    systemPrompt: SYSTEM_PROMPTS.mentorHint,
    userPrompt: `Ticket ${ticket.id} (${ticket.title}):\n${ticket.context}\nStarter:\n${ticket.starterCode}\nGive 1 Socratic hint without solving it.`,
    schema: MentorHintOutputSchema,
    fallback: hintFallback,
  });

  const reviewRes = await callGeminiJSON({
    taskKey: "codeReview",
    systemPrompt: SYSTEM_PROMPTS.codeReview,
    userPrompt: `Ticket ${ticket.id} (${ticket.title}):\nReference passing solution:\n${ticket.referenceSolution}\nAll tests passed (score 1.0). Write a concise PR approval review.`,
    schema: CodeReviewOutputSchema,
    fallback: reviewFallback,
  });

  return {
    brief: briefRes.data,
    hint: hintRes.data,
    review: reviewRes.data,
  };
}

async function generateOrSeedCareerMatch(
  profile: StudentProfile,
  exampleId: string,
  hasKey: boolean
) {
  const scored = computeRotationScores(profile, ROLES, {}, {}, TICKETS);
  const top2 =
    exampleId === "example_1"
      ? ["ai_ml_engineer", "data_scientist"]
      : scored.slice(0, 2).map((s) => s.roleId);

  const primary = ROLE_MAP[top2[0]!]!;
  const recSkills =
    exampleId === "example_1"
      ? ["python", "statistics", "linear_algebra", "ml_fundamentals"]
      : primary.skills.slice(0, 4).map((s) => s.skillId);

  const beginnerProj =
    primary.projectIdeas.find((p) => p.level === "beginner") ??
    primary.projectIdeas[0];

  const seeded = () => ({
    recommendedRoleIds: top2,
    whyYou: `Your ${profile.branch} background, interests in ${profile.interestTags.join(", ")}, and rotation signals point directly to ${top2.map((id) => ROLE_MAP[id]?.title ?? id).join(" and ")}.`,
    suggestedNextStep: `Join the ${primary.teamName} and verify ${recSkills.slice(0, 3).map((s) => SKILL_MAP[s]?.name ?? s).join(", ")} with live tickets.`,
    recommendedSkillIds: recSkills,
    suggestedAction: beginnerProj
      ? `Build the beginner project "${beginnerProj.title}" (${beginnerProj.estimatedHours}h) to prove applied readiness.`
      : `Complete 2 foundation tickets in ${primary.teamName}.`,
  });

  if (!hasKey) return seeded();

  const res = await callGeminiJSON({
    taskKey: "careerMatch",
    systemPrompt: SYSTEM_PROMPTS.careerMatch,
    userPrompt: `Student: ${compactProfileSummary(profile)}\nCandidate roles: ${top2.join(", ")}\nRecommend roles from [${top2.join(", ")}] and skills from [${recSkills.join(", ")}].`,
    schema: CareerMatchOutputSchema,
    fallback: seeded,
  });
  return res.data;
}

async function generateOrSeedPerformanceReview(
  profile: StudentProfile,
  exampleId: string,
  hasKey: boolean
) {
  const roleId =
    profile.goalRoleId !== "not_sure" && ROLE_MAP[profile.goalRoleId]
      ? profile.goalRoleId
      : exampleId === "example_1"
      ? "ai_ml_engineer"
      : "full_stack_developer";
  const role = ROLE_MAP[roleId]!;
  const levels = skillLevels([], profile.selfRatings, Object.keys(SKILL_MAP), []);
  const readiness = hireReadiness(levels, role);
  const roleGaps = gaps(levels, role, SKILL_MAP);

  const existingLabel =
    exampleId === "example_2"
      ? "Frontend Fundamentals"
      : "Python & Quantitative Foundations";
  const developIds =
    exampleId === "example_2"
      ? ["react", "backend_development", "rest_apis", "databases", "git"]
      : roleGaps
          .filter((g) => g.gap >= 2 || g.verified === 0)
          .slice(0, 5)
          .map((g) => g.skillId);

  const totalHours = roleGaps.reduce((s, g) => s + g.estimatedHours, 0);

  const seeded = () => ({
    summary: `Your verified Hire Readiness for ${role.title} is ${readiness}%. You bring ${existingLabel}, and closing your core gaps takes roughly ${totalHours} hours.`,
    existingSkillsLabel: existingLabel,
    skillsToDevelop: developIds,
    identifiedGap:
      exampleId === "example_2"
        ? "No verified full-stack component, backend API, or relational database experience yet."
        : `Missing verified proof in ${developIds.slice(0, 3).map((id) => SKILL_MAP[id]?.name ?? id).join(", ")}.`,
    recommendedNextStep:
      exampleId === "example_2"
        ? "Verify your HTML/CSS/JS fundamentals with quick tickets, then build a structured React + Node/REST + SQL sprint plan."
        : `Start your Sprint Plan focusing on ${developIds.slice(0, 3).map((id) => SKILL_MAP[id]?.name ?? id).join(", ")}.`,
    encouragement:
      "Every passed ticket turns unverified confidence into real Hire Readiness—let's build momentum one sprint at a time!",
  });

  if (!hasKey) {
    return { [role.id]: seeded(), _default: seeded() };
  }

  const res = await callGeminiJSON({
    taskKey: "performanceReview",
    systemPrompt: SYSTEM_PROMPTS.performanceReview,
    userPrompt: `Student: ${compactProfileSummary(profile)}\nRole: ${role.title}\nExisting label: ${existingLabel}\nDevelop IDs: ${developIds.join(", ")}\nWrite Meera's review.`,
    schema: PerformanceReviewOutputSchema,
    fallback: seeded,
  });

  return { [role.id]: res.data, _default: res.data };
}

async function generateOrSeedSprintPlan(
  profile: StudentProfile,
  exampleId: string,
  hasKey: boolean
) {
  const roleId =
    profile.goalRoleId !== "not_sure" && ROLE_MAP[profile.goalRoleId]
      ? profile.goalRoleId
      : exampleId === "example_1"
      ? "ai_ml_engineer"
      : "full_stack_developer";
  const role = ROLE_MAP[roleId]!;
  const levels = skillLevels([], profile.selfRatings, Object.keys(SKILL_MAP), []);
  const readiness = hireReadiness(levels, role);
  const roleGaps = gaps(levels, role, SKILL_MAP);
  const planResult = planSprints(
    roleGaps,
    profile.hoursPerWeek,
    profile.targetWeeks,
    SKILL_MAP
  );
  const { validTicketIds, validResourceIds, validProjectIds } =
    buildCandidateIdsForRole(role.id);

  const hydrated = hydrateSprintsFromAi({
    aiSprints: [],
    skeletons: planResult.sprints,
    roleId: role.id,
    hoursPerWeek: profile.hoursPerWeek,
    startDateIso: "2026-12-01",
    readiness,
    validTicketIds,
    validResourceIds,
    validProjectIds,
  });

  const seeded = () => ({
    sprints: hydrated.map((sp) => ({
      sprint: sp.sprint,
      goal: sp.goal,
      items: sp.items.map((it) => ({
        id: it.id,
        kind: it.kind,
        refId: it.refId,
        skillId: it.skillId,
        title: it.title,
        hours: it.hours,
        doneWhen: it.doneWhen,
      })),
      demoDay: sp.demoDay.title,
    })),
  });

  const subKey = `${role.id}_${profile.hoursPerWeek}x${profile.targetWeeks}`;

  if (!hasKey) {
    return { [subKey]: seeded(), _default: seeded() };
  }

  const res = await callGeminiJSON({
    taskKey: "sprintPlan",
    systemPrompt: SYSTEM_PROMPTS.sprintPlan,
    userPrompt: `Student: ${compactProfileSummary(profile)}\nRole: ${role.title}\nSkeletons:\n${JSON.stringify(planResult.sprints)}`,
    schema: SprintPlanOutputSchema,
    fallback: seeded,
  });

  return { [subKey]: res.data, _default: res.data };
}

function seedProofChecks() {
  const gen = (skillName: string) => ({
    questions: [
      {
        id: "q1",
        kind: "conceptual" as const,
        prompt: `What core problem does ${skillName} solve, and when would a simpler alternative fall short?`,
      },
      {
        id: "q2",
        kind: "applied" as const,
        prompt: `Describe one common bug or edge case in ${skillName} and how you test against it.`,
      },
    ],
  });
  const grade = () => ({
    results: [
      { id: "q1", score: 8, feedback: "Clear conceptual explanation with accurate trade-offs." },
      { id: "q2", score: 8, feedback: "Practical edge-case test strategy." },
    ],
    averageScore: 8,
    passed: true,
  });
  return {
    proofCheckGenerate: {
      python: gen("Python"),
      statistics: gen("Statistics"),
      react: gen("React"),
      _default: gen("this skill"),
    },
    proofCheckGrade: {
      _default: grade(),
    },
  };
}

function seedStandupAndReplan(profile: StudentProfile, sprintData: { sprints: Array<{ sprint: number; goal: string; items: Array<{ id: string; kind: "ticket" | "learn" | "project"; refId: string; skillId?: string; title: string; hours: number; doneWhen: string }>; demoDay: string }> }) {
  const standup = {
    reply: `Got it, ${profile.name}—university exams always come first! I've trimmed this week's sprint down to 3 hours so you can stay on track without burning out.`,
    action: "replan" as const,
    replanReason: "Exam week: reduced available time to 3 hours",
    arjunHint:
      "Arjun's hint on DL-207: Join customers and orders on customer_id, keep only status = 'completed' in WHERE, and filter total_spend >= 1000 in HAVING after GROUP BY.",
  };

  const replan = {
    sprints: sprintData.sprints.map((sp) => ({
      ...sp,
      items: sp.items.slice(0, 1).map((it) => ({
        ...it,
        hours: Math.min(3, it.hours),
      })),
    })),
    changelog: [
      {
        change: "Reduced this week's sprint load to 3 hours",
        reason: "Exam week constraint shared in standup",
      },
    ],
  };

  return { standup, replan };
}

async function main() {
  loadEnvLocal();
  const hasKey = Boolean(process.env.GEMINI_API_KEY?.trim());
  console.log(
    hasKey
      ? `Building demo-cache.json using Gemini (${process.env.GEMINI_MODEL || "gemini-2.5-flash"})...`
      : "No GEMINI_API_KEY found in .env.local — building validated baseline demo-cache.json..."
  );

  const cachePath = path.join(process.cwd(), "data", "demo-cache.json");
  const existing = fs.existsSync(cachePath)
    ? (JSON.parse(fs.readFileSync(cachePath, "utf8")) as Record<string, unknown>)
    : {};

  for (const ex of EXAMPLES) {
    const profile: StudentProfile = {
      ...ex.profile,
      id: `student_${ex.id}`,
      createdAt: "2026-11-29T00:00:00.000Z",
    };

    const bucket = (existing[ex.id] as Record<string, unknown> | undefined) ?? {};
    bucket.welcome = await generateOrSeedWelcome(profile, hasKey);

    const ticketBriefs: Record<string, unknown> =
      (bucket.ticketBrief as Record<string, unknown> | undefined) ?? {};
    const mentorHints: Record<string, unknown> =
      (bucket.mentorHint as Record<string, unknown> | undefined) ?? {};
    const codeReviews: Record<string, unknown> =
      (bucket.codeReview as Record<string, unknown> | undefined) ?? {};

    const ticketIds = KEY_TICKETS_BY_EXAMPLE[ex.id] ?? ["DL-101"];
    for (const tid of ticketIds) {
      const ticket = TICKET_MAP[tid];
      if (!ticket) continue;
      const td = await generateOrSeedTicketData(profile, ticket, hasKey);
      ticketBriefs[tid] = td.brief;
      mentorHints[tid] = td.hint;
      codeReviews[tid] = td.review;
    }

    // Also include _default entries so any ticket works smoothly in Demo Mode
    bucket.ticketBrief = {
      ...ticketBriefs,
      _default: {
        brief: "",
        whyRelevant: `Hands-on workplace practice ticket tailored for your ${profile.branch} growth.`,
      },
    };
    bucket.mentorHint = {
      ...mentorHints,
      _default: {
        hint: "Re-read the exact contract and test the smallest edge case (empty input, boundary values, or missing tags) first.",
        guidingQuestion: "What does your current code output for the first failing assertion?",
        conceptTag: "debugging",
      },
    };
    bucket.codeReview = {
      ...codeReviews,
      _default: {
        verdict: "approved",
        score: 1.0,
        summary: "Clean work — your solution passes all automated checks!",
        goodThings: ["All automated test checks pass cleanly."],
        improvements: [],
        conceptToRevise: null,
      },
    };
    bucket.careerMatch = await generateOrSeedCareerMatch(profile, ex.id, hasKey);
    bucket.performanceReview = await generateOrSeedPerformanceReview(
      profile,
      ex.id,
      hasKey
    );
    bucket.sprintPlan = await generateOrSeedSprintPlan(profile, ex.id, hasKey);
    const pc = seedProofChecks();
    bucket.proofCheckGenerate = pc.proofCheckGenerate;
    bucket.proofCheckGrade = pc.proofCheckGrade;
    const spMap = bucket.sprintPlan as Record<string, { sprints: Array<{ sprint: number; goal: string; items: Array<{ id: string; kind: "ticket" | "learn" | "project"; refId: string; skillId?: string; title: string; hours: number; doneWhen: string }>; demoDay: string }> }>;
    const sr = seedStandupAndReplan(profile, spMap._default!);
    bucket.standup = sr.standup;
    bucket.sprintReplan = sr.replan;
    bucket.kudos = {
      ticket_passed: {
        message: `Great job ${profile.name}! Shipped ticket with all tests passing and raised your verified skill level.`,
      },
      demo_day: {
        message: `Sprint Demo Day completed, ${profile.name}! Consistent weekly execution builds real engineering proof.`,
      },
      project_approved: {
        message: `Project approved, ${profile.name}! Strong applied engineering ready for your Verified Skill Record.`,
      },
      promotion: {
        message: `Promotion earned, ${profile.name}! Every test you passed moved your readiness up cleanly.`,
      },
      _default: {
        message: `Well done, ${profile.name}! Another verified milestone shipped at DayOne Labs.`,
      },
    };

    const roleIdForProjects =
      profile.goalRoleId !== "not_sure" && ROLE_MAP[profile.goalRoleId]
        ? profile.goalRoleId
        : ex.id === "example_1"
        ? "ai_ml_engineer"
        : "full_stack_developer";
    const projRole = ROLE_MAP[roleIdForProjects]!;
    const p1 = projRole.projectIdeas[0]!;
    const p2 = projRole.projectIdeas[1] ?? p1;
    const p3 = projRole.projectIdeas[2] ?? p2;

    const assignedProjectsPayload = {
      projects: [
        {
          projectId: p1.id,
          slot: "confidence" as const,
          title: p1.title,
          whyForYou: `Confidence builder aligned with ${profile.branch}.`,
          skillsCovered: p1.skillIds,
          gapsClosed: p1.skillIds.slice(0, 2),
          steps: [
            "Initialize repository and README",
            "Create clean sample dataset/inputs",
            "Implement core logic cleanly",
            "Add validation and unit tests",
            "Verify acceptance criteria and push",
          ],
          acceptanceCriteria: p1.acceptanceCriteria,
          estimatedHours: p1.estimatedHours,
        },
        {
          projectId: p2.id,
          slot: "gap_closer" as const,
          title: p2.title,
          whyForYou: `Closes key gaps for ${projRole.title}.`,
          skillsCovered: p2.skillIds,
          gapsClosed: p2.skillIds,
          steps: [
            "Design schema and module contracts",
            "Implement end-to-end feature flow",
            "Add edge-case automated tests",
            "Document architecture in README",
            "Verify acceptance criteria",
          ],
          acceptanceCriteria: p2.acceptanceCriteria,
          estimatedHours: p2.estimatedHours,
        },
        {
          projectId: p3.id,
          slot: "stretch" as const,
          title: p3.title,
          whyForYou: `Interview-ready stretch deliverable for ${projRole.title}.`,
          skillsCovered: p3.skillIds,
          gapsClosed: p3.skillIds,
          steps: [
            "Define scope and benchmark criteria",
            "Implement core pipeline or service",
            "Add error recovery and tests",
            "Document latency or accuracy checks",
            "Publish reproducible setup",
          ],
          acceptanceCriteria: p3.acceptanceCriteria,
          estimatedHours: p3.estimatedHours,
        },
      ],
    };

    bucket.projectAssign = {
      [projRole.id]: assignedProjectsPayload,
      _default: assignedProjectsPayload,
    };

    bucket.projectReview = {
      _default: {
        verdict: "approved",
        metCriteria: p1.acceptanceCriteria,
        missingCriteria: [],
        nextImprovement: "Add sample screenshots or test output logs to your README.",
        resumeBullets: [
          `Built ${p1.title} using ${p1.skillIds.map((s) => SKILL_MAP[s]?.name ?? s).join(", ")} with automated validation tests.`,
          `Structured clean error handling and reproducible documentation meeting all acceptance criteria.`,
        ],
      },
    };

    bucket.interviewEvaluate = {
      _default: {
        score: 8,
        strengths: ["Clear explanation grounded in practical engineering trade-offs."],
        improvements: ["Add a concrete edge case or metric from a shipped ticket."],
        modelAnswerOutline:
          "1) State the core concept. 2) Explain trade-offs. 3) Connect to a real ticket or project.",
        followUp: "How would you test edge cases for that design?",
      },
    };

    bucket.riyaChat = {
      internships: {
        reply: `Keep building verified proof in ${projRole.title} tickets and ship 1 project—reaching Junior tier (30% readiness + 5 tickets) makes internship applications much stronger.`,
        suggestedFollowUps: [
          "I'm behind, what should I cut?",
          "Which companies hire for my role in India?",
        ],
      },
      behind: {
        reply: `Protect your highest-priority gap tickets first and pause stretch reading. Head to #standup and update your weekly hours so Meera rebalances cleanly.`,
        suggestedFollowUps: ["Am I ready for internships?", "Explain overfitting simply"],
      },
      overfitting: {
        reply:
          "Overfitting happens when a model memorizes training noise instead of learning general patterns—fix it with a clean train/validation split, simpler model depth, or regularization.",
        suggestedFollowUps: ["Am I ready for internships?"],
      },
      companies: {
        reply: `In India, ${projRole.title} roles span product startups, SaaS companies, fintechs, and global capability centers. Focus on verifiable projects and strong fundamentals rather than chasing specific unverified openings.`,
        suggestedFollowUps: ["Am I ready for internships?"],
      },
      _default: {
        reply: `You're making steady progress toward ${projRole.title}. Focus on verifying your top gap skills with live tickets and one clean GitHub project.`,
        suggestedFollowUps: ["Am I ready for internships?", "Explain overfitting simply"],
      },
    };

    bucket.jdAnalyze = {
      roleTitle: "Full Stack Developer",
      matchedRoleId: "full_stack_developer",
      seniority: "Intern / Fresher",
      requiredSkillIds: [
        "html",
        "css",
        "javascript",
        "react",
        "nodejs",
        "rest_apis",
        "sql",
        "git",
        "typescript",
      ],
      unmatchedTerms: ["GraphQL"],
      responsibilities: [
        "Build React frontend components",
        "Develop Node.js REST APIs and SQL schemas",
        "Collaborate with Git pull requests",
      ],
    };

    existing[ex.id] = bucket;
    console.log(`  Built cache for ${ex.id} (${profile.name})`);
  }

  fs.writeFileSync(cachePath, JSON.stringify(existing, null, 2) + "\n", "utf8");
  console.log("Wrote data/demo-cache.json successfully.");
}

main();
