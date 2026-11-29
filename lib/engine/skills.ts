import type {
  ProofCheckEvidence,
  Role,
  Skill,
  SkillGap,
  SkillLevelMap,
  TicketEvidence,
} from "@/lib/types";

/**
 * Computes verified skill levels (from passed tickets >= 0.7 and passed proof checks)
 * while retaining unverified self-ratings separately.
 */
export function skillLevels(
  evidence: TicketEvidence[],
  selfRatings: Record<string, number>,
  allSkillIds: string[],
  proofChecks: ProofCheckEvidence[] = []
): SkillLevelMap {
  const result: SkillLevelMap = {};

  for (const skillId of allSkillIds) {
    const selfLevel = Math.max(0, Math.min(5, selfRatings[skillId] ?? 0));
    result[skillId] = {
      skillId,
      verifiedLevel: 0,
      selfLevel,
      effectiveLevel: selfLevel,
      unverified: true,
      evidenceCount: 0,
    };
  }

  for (const ev of evidence) {
    if (ev.score >= 0.7) {
      for (const skillId of ev.skillIds) {
        const entry = result[skillId] ?? {
          skillId,
          verifiedLevel: 0,
          selfLevel: Math.max(0, Math.min(5, selfRatings[skillId] ?? 0)),
          effectiveLevel: 0,
          unverified: true,
          evidenceCount: 0,
        };
        entry.verifiedLevel = Math.max(entry.verifiedLevel, ev.level);
        entry.evidenceCount += 1;
        entry.unverified = false;
        entry.effectiveLevel = entry.verifiedLevel;
        result[skillId] = entry;
      }
    }
  }

  for (const pc of proofChecks) {
    if (pc.passed) {
      const entry = result[pc.skillId] ?? {
        skillId: pc.skillId,
        verifiedLevel: 0,
        selfLevel: Math.max(0, Math.min(5, selfRatings[pc.skillId] ?? 0)),
        effectiveLevel: 0,
        unverified: true,
        evidenceCount: 0,
      };
      entry.verifiedLevel = Math.min(
        5,
        Math.max(entry.verifiedLevel, pc.levelAchieved)
      );
      entry.evidenceCount += 1;
      entry.unverified = false;
      entry.effectiveLevel = entry.verifiedLevel;
      result[pc.skillId] = entry;
    }
  }

  return result;
}

/**
 * Computes Hire Readiness (0-100) using verified skill levels only:
 * sum(min(current, target) * weight) / sum(target * weight) * 100.
 */
export function hireReadiness(levels: SkillLevelMap, role: Role): number {
  let achieved = 0;
  let total = 0;

  for (const req of role.skills) {
    const current = levels[req.skillId]?.verifiedLevel ?? 0;
    achieved += Math.min(current, req.targetLevel) * req.weight;
    total += req.targetLevel * req.weight;
  }

  if (total === 0) return 0;
  return Math.round((achieved / total) * 100);
}

/**
 * Computes per-skill gaps against a role, preserving verified vs self-rated views.
 */
export function gaps(
  levels: SkillLevelMap,
  role: Role,
  skillMap: Record<string, Skill>
): SkillGap[] {
  return role.skills
    .map((req) => {
      const info = levels[req.skillId];
      const skill = skillMap[req.skillId];
      const current = info?.effectiveLevel ?? 0;
      const verified = info?.verifiedLevel ?? 0;
      const selfRated = info?.selfLevel ?? 0;
      const unverified = info?.unverified ?? true;
      const gap = Math.max(0, req.targetLevel - current);
      const priority = gap * req.weight;
      const hoursPerLevel = skill?.hoursPerLevel ?? 4;
      const estimatedHours = gap * hoursPerLevel;
      const classification: SkillGap["classification"] =
        gap === 0 ? "strength" : gap === 1 ? "developing" : "missing";

      return {
        skillId: req.skillId,
        skillName: skill?.name ?? req.skillId,
        current,
        verified,
        selfRated,
        target: req.targetLevel,
        gap,
        weight: req.weight,
        priority,
        estimatedHours,
        classification,
        unverified,
      };
    })
    .sort((a, b) => b.priority - a.priority || b.gap - a.gap);
}
