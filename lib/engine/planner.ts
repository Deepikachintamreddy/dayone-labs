import type {
  PhaseGroup,
  Skill,
  SkillGap,
  Sprint,
  SprintPlanResult,
  SprintSkeleton,
} from "@/lib/types";

const CATEGORY_ORDER: Record<string, number> = {
  programming: 1,
  math: 2,
  web_frontend: 2,
  data: 3,
  cs_core: 3,
  web_backend: 4,
  ml: 5,
  devops: 5,
  cloud: 6,
  security: 6,
  mobile: 6,
  product: 6,
  soft: 7,
};

function focusTitleForSkills(
  skillIds: string[],
  skillMap: Record<string, Skill>
): string {
  if (skillIds.length === 0) return "Practical Application";
  const categories = new Set(
    skillIds.map((id) => skillMap[id]?.category ?? "programming")
  );
  if (
    (categories.has("programming") || categories.has("math")) &&
    !categories.has("ml") &&
    !categories.has("data")
  ) {
    return "Python and Mathematics";
  }
  if (categories.has("ml")) {
    return "Machine Learning";
  }
  if (categories.has("data") || categories.has("cs_core")) {
    return "Data Analysis";
  }
  if (categories.has("web_frontend")) {
    return "Frontend Foundations";
  }
  if (categories.has("web_backend")) {
    return "Backend & APIs";
  }
  return skillIds
    .slice(0, 2)
    .map((id) => skillMap[id]?.name ?? id)
    .join(" & ");
}

/**
 * Topologically sorts needed skills (adding missing prerequisites automatically)
 * and packs them into 1-week sprints using 80% learning/tickets and 20% project hours.
 */
export function planSprints(
  skillGaps: SkillGap[],
  hoursPerWeek: number,
  targetWeeks: number,
  skillMap: Record<string, Skill>
): SprintPlanResult {
  const safeHours = Math.max(2, hoursPerWeek);
  const safeWeeks = Math.max(1, targetWeeks);

  // Collect all skills with gap > 0 plus any transitive prerequisites not yet at target
  const gapMap = new Map<string, SkillGap>();
  for (const g of skillGaps) {
    if (g.gap > 0) {
      gapMap.set(g.skillId, g);
    }
  }

  const neededIds = new Set<string>(gapMap.keys());
  const queue = Array.from(neededIds);
  while (queue.length > 0) {
    const id = queue.shift()!;
    const skill = skillMap[id];
    if (!skill) continue;
    for (const prereq of skill.prerequisites) {
      if (!neededIds.has(prereq)) {
        // Only add prerequisite if it wasn't already satisfied in skillGaps (gap === 0)
        const existing = skillGaps.find((g) => g.skillId === prereq);
        if (!existing || existing.gap > 0) {
          neededIds.add(prereq);
          queue.push(prereq);
          if (!gapMap.has(prereq)) {
            const pSkill = skillMap[prereq];
            gapMap.set(prereq, {
              skillId: prereq,
              skillName: pSkill?.name ?? prereq,
              current: existing?.current ?? 0,
              verified: existing?.verified ?? 0,
              selfRated: existing?.selfRated ?? 0,
              target: 1,
              gap: 1,
              weight: 2,
              priority: 2,
              estimatedHours: pSkill?.hoursPerLevel ?? 4,
              classification: "missing",
              unverified: true,
            });
          }
        }
      }
    }
  }

  // Topological sort (Kahn's algorithm) with deterministic category + priority ordering
  const inDegree = new Map<string, number>();
  const dependents = new Map<string, string[]>();
  for (const id of neededIds) {
    inDegree.set(id, 0);
    dependents.set(id, []);
  }
  for (const id of neededIds) {
    const prereqs = skillMap[id]?.prerequisites ?? [];
    for (const pre of prereqs) {
      if (neededIds.has(pre)) {
        inDegree.set(id, (inDegree.get(id) ?? 0) + 1);
        dependents.get(pre)!.push(id);
      }
    }
  }

  const ready: string[] = [];
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) ready.push(id);
  }

  const sortReady = (arr: string[]) =>
    arr.sort((a, b) => {
      const catA = CATEGORY_ORDER[skillMap[a]?.category ?? "soft"] ?? 9;
      const catB = CATEGORY_ORDER[skillMap[b]?.category ?? "soft"] ?? 9;
      if (catA !== catB) return catA - catB;
      const prioA = gapMap.get(a)?.priority ?? 0;
      const prioB = gapMap.get(b)?.priority ?? 0;
      if (prioB !== prioA) return prioB - prioA;
      return a.localeCompare(b);
    });

  const orderedSkills: string[] = [];
  while (ready.length > 0) {
    sortReady(ready);
    const current = ready.shift()!;
    orderedSkills.push(current);
    for (const dep of dependents.get(current) ?? []) {
      const nextDeg = (inDegree.get(dep) ?? 1) - 1;
      inDegree.set(dep, nextDeg);
      if (nextDeg === 0) {
        ready.push(dep);
      }
    }
  }

  // Fallback for any cycle protection
  for (const id of neededIds) {
    if (!orderedSkills.includes(id)) orderedSkills.push(id);
  }

  const totalLearningHours = orderedSkills.reduce(
    (acc, id) => acc + (gapMap.get(id)?.estimatedHours ?? 4),
    0
  );
  const learningPerWeek = Math.round(safeHours * 0.8 * 10) / 10;
  const projectPerWeek = Math.round((safeHours - learningPerWeek) * 10) / 10;

  // When >= 6 weeks and learning fits inside (targetWeeks - 1 or 2) sprints, reserve final sprints for Practical Application
  const learningCapacityAllWeeks = Math.round(learningPerWeek * safeWeeks * 10) / 10;
  const feasible = totalLearningHours <= learningCapacityAllWeeks;

  const remainingBySkill = new Map<string, number>();
  for (const id of orderedSkills) {
    remainingBySkill.set(id, gapMap.get(id)?.estimatedHours ?? 4);
  }

  const sprints: SprintSkeleton[] = [];
  let skillIdx = 0;

  for (let w = 1; w <= safeWeeks; w++) {
    const isCapstoneSprint =
      safeWeeks >= 6 &&
      w > safeWeeks - 2 &&
      totalLearningHours <= learningPerWeek * (safeWeeks - 2) + 2;

    let weekLearnBudget = isCapstoneSprint
      ? Math.max(0, Math.min(learningPerWeek, totalLearningHours))
      : learningPerWeek;
    const focusSkillIds: string[] = [];

    if (!isCapstoneSprint || skillIdx < orderedSkills.length) {
      let usedLearn = 0;
      while (skillIdx < orderedSkills.length && usedLearn < weekLearnBudget) {
        const sid = orderedSkills[skillIdx]!;
        const rem = remainingBySkill.get(sid) ?? 0;
        if (rem <= 0) {
          skillIdx++;
          continue;
        }
        if (!focusSkillIds.includes(sid)) {
          focusSkillIds.push(sid);
        }
        const take = Math.min(rem, weekLearnBudget - usedLearn);
        usedLearn = Math.round((usedLearn + take) * 10) / 10;
        const left = Math.round((rem - take) * 10) / 10;
        remainingBySkill.set(sid, left);
        if (left <= 0) {
          skillIdx++;
        }
      }
      weekLearnBudget = usedLearn;
    }

    const weekProjectBudget =
      focusSkillIds.length === 0
        ? safeHours
        : Math.min(
            safeHours - weekLearnBudget,
            Math.max(projectPerWeek, safeHours - weekLearnBudget)
          );

    sprints.push({
      sprint: w,
      focusSkillIds,
      learningHoursBudget: weekLearnBudget,
      projectHoursBudget: Math.round(weekProjectBudget * 10) / 10,
      totalHoursBudget: Math.min(
        safeHours,
        Math.round((weekLearnBudget + weekProjectBudget) * 10) / 10
      ),
    });
  }

  const deferredSkills: string[] = [];
  for (const id of orderedSkills) {
    if ((remainingBySkill.get(id) ?? 0) > 0) {
      deferredSkills.push(id);
    }
  }

  const suggestedWeeks = Math.max(
    safeWeeks,
    Math.ceil(totalLearningHours / Math.max(1, learningPerWeek)) +
      (safeWeeks >= 6 ? 2 : 0)
  );
  const suggestedHoursPerWeek = Math.min(
    40,
    Math.ceil(totalLearningHours / Math.max(1, safeWeeks * 0.8))
  );

  return {
    feasible,
    totalRequiredHours: Math.round(totalLearningHours * 10) / 10,
    availableHours: learningCapacityAllWeeks,
    sprints,
    deferredSkills,
    suggestedWeeks,
    suggestedHoursPerWeek,
    orderedSkills,
  };
}

/**
 * Groups consecutive sprints by learning focus into high-level phases
 * for the "Plan at a glance" table.
 */
export function groupPhases(
  sprints: Sprint[],
  skillMap: Record<string, Skill>
): PhaseGroup[] {
  if (sprints.length === 0) return [];

  const phases: PhaseGroup[] = [];
  let currentLabel = "";
  let currentSprints: Sprint[] = [];

  const getLabel = (s: Sprint): string => {
    const hasOnlyProject =
      s.items.length > 0 && s.items.every((it) => it.kind === "project");
    if (s.focusSkillIds.length === 0 || hasOnlyProject) {
      return "Practical Application";
    }
    return focusTitleForSkills(s.focusSkillIds, skillMap);
  };

  const flush = () => {
    if (currentSprints.length === 0) return;
    const first = currentSprints[0]!;
    const last = currentSprints[currentSprints.length - 1]!;
    const timeline =
      first.sprint === last.sprint
        ? `Week ${first.sprint}`
        : `Weeks ${first.sprint}-${last.sprint}`;
    const activityTitles = Array.from(
      new Set(
        currentSprints.flatMap((sp) =>
          sp.items.slice(0, 2).map((it) => it.title)
        )
      )
    ).slice(0, 3);
    phases.push({
      phase: phases.length + 1,
      timeline,
      learningFocus: currentLabel,
      suggestedActivity:
        activityTitles.length > 0
          ? activityTitles.join("; ")
          : currentSprints.map((sp) => sp.goal).slice(0, 2).join("; "),
      sprintNumbers: currentSprints.map((sp) => sp.sprint),
    });
  };

  for (const sp of sprints) {
    const label = getLabel(sp);
    if (label !== currentLabel && currentSprints.length > 0) {
      flush();
      currentSprints = [sp];
      currentLabel = label;
    } else {
      currentLabel = label;
      currentSprints.push(sp);
    }
  }
  flush();

  return phases;
}
