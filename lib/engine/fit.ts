import type { FitResult, Role, StudentProfile } from "@/lib/types";

const TECH_BRANCH_KEYWORDS = [
  "computer",
  "cs",
  "cse",
  "it",
  "information",
  "ai",
  "data",
  "software",
  "ece",
  "electronics",
  "mca",
  "bca",
];

/**
 * Computes deterministic role fit (0 to 100):
 * 50% interest tag overlap + 35% weighted skill overlap + 15% education fit.
 */
export function teamFit(profile: StudentProfile, role: Role): FitResult {
  const reasons: string[] = [];

  // 1. 50% Interest tag overlap
  const profileInterests = new Set(profile.interestTags);
  const matchedInterests = role.interestTags.filter((tag) =>
    profileInterests.has(tag)
  );
  const denomInterests = Math.max(
    1,
    Math.min(profileInterests.size || 1, role.interestTags.length)
  );
  const interestRatio =
    profileInterests.size === 0
      ? 0
      : Math.min(1, matchedInterests.length / denomInterests);
  const interestScore = Math.round(interestRatio * 50 * 10) / 10;

  if (matchedInterests.length > 0) {
    reasons.push(
      `Matches your interests in ${matchedInterests
        .map((t) => t.replace(/_/g, " "))
        .join(", ")}`
    );
  }

  // 2. 35% Weighted skill overlap
  let achievedWeighted = 0;
  let totalWeighted = 0;
  const matchedSkillIds: string[] = [];

  for (const req of role.skills) {
    const rating = Math.max(0, Math.min(5, profile.selfRatings[req.skillId] ?? 0));
    achievedWeighted += Math.min(rating, req.targetLevel) * req.weight;
    totalWeighted += req.targetLevel * req.weight;
    if (rating > 0) {
      matchedSkillIds.push(req.skillId.replace(/_/g, " "));
    }
  }

  const skillRatio = totalWeighted > 0 ? achievedWeighted / totalWeighted : 0;
  const skillScore = Math.round(skillRatio * 35 * 10) / 10;

  if (matchedSkillIds.length > 0) {
    reasons.push(
      `Builds on your existing skills: ${matchedSkillIds.slice(0, 3).join(", ")}`
    );
  }

  // 3. 15% Education fit
  const eduText = `${profile.degree} ${profile.branch}`.toLowerCase();
  const isTechBranch = TECH_BRANCH_KEYWORDS.some((kw) => eduText.includes(kw));
  let educationScore = isTechBranch ? 15 : 10;
  if (
    role.teamId === "product" &&
    (eduText.includes("bba") || eduText.includes("mba") || eduText.includes("management"))
  ) {
    educationScore = 15;
  }
  if (educationScore === 15) {
    reasons.push(`Strong background alignment from ${profile.degree} ${profile.branch}`.trim());
  }

  if (reasons.length === 0) {
    reasons.push(`Beginner-friendly entry path into ${role.teamName}`);
  }

  const score = Math.min(
    100,
    Math.max(0, Math.round(interestScore + skillScore + educationScore))
  );

  return {
    roleId: role.id,
    score,
    interestScore,
    skillScore,
    educationScore,
    reasons,
  };
}
