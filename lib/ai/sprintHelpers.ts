import { ROLE_MAP, SKILL_MAP, TICKET_MAP, TICKETS } from "@/lib/data";
import type { Sprint, SprintItem, SprintSkeleton } from "@/lib/types";
import type { SprintPlanOutput } from "./schemas";

function addDaysIso(baseIso: string, days: number): string {
  const d = new Date(`${baseIso.slice(0, 10)}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Deterministically validates AI sprint items against allowed IDs,
 * enforces weekly hour caps, injects fallback items if empty,
 * attaches real calendar dates, and ensures capstone projects in the last 2 sprints.
 */
export function hydrateSprintsFromAi(params: {
  aiSprints: SprintPlanOutput["sprints"];
  skeletons: SprintSkeleton[];
  roleId: string;
  hoursPerWeek: number;
  startDateIso: string;
  readiness: number;
  validTicketIds: Set<string>;
  validResourceIds: Set<string>;
  validProjectIds: Set<string>;
}): Sprint[] {
  const {
    aiSprints,
    skeletons,
    roleId,
    hoursPerWeek,
    startDateIso,
    readiness,
    validTicketIds,
    validResourceIds,
    validProjectIds,
  } = params;

  const role = ROLE_MAP[roleId];
  const aiMap = new Map(aiSprints.map((s) => [s.sprint, s]));
  const totalSprints = skeletons.length;

  const targetProjLevel =
    readiness >= 65 ? "advanced" : readiness >= 30 ? "intermediate" : "beginner";
  const chosenProject =
    role?.projectIdeas.find((p) => p.level === targetProjLevel) ??
    role?.projectIdeas[0];

  const usedTicketIds = new Set<string>();

  return skeletons.map((sk) => {
    const aiMatch = aiMap.get(sk.sprint);
    const startDate = addDaysIso(startDateIso, (sk.sprint - 1) * 7);
    const endDate = addDaysIso(startDateIso, sk.sprint * 7 - 1);
    const isFinalTwo = totalSprints >= 2 && sk.sprint > totalSprints - 2;

    const validItems: SprintItem[] = [];
    for (const raw of aiMatch?.items ?? []) {
      const ok =
        (raw.kind === "ticket" && validTicketIds.has(raw.refId)) ||
        (raw.kind === "learn" && validResourceIds.has(raw.refId)) ||
        (raw.kind === "project" && validProjectIds.has(raw.refId));
      if (!ok) continue;

      if (raw.kind === "ticket") usedTicketIds.add(raw.refId);

      validItems.push({
        id: raw.id || `sp${sk.sprint}_it${validItems.length + 1}`,
        kind: raw.kind,
        refId: raw.refId,
        skillId: raw.skillId ?? sk.focusSkillIds[0],
        title: raw.title,
        hours: Math.max(0.5, Math.round(raw.hours * 2) / 2),
        doneWhen: raw.doneWhen,
        status: "todo",
      });
    }

    // Fill deterministic items if AI returned empty or all invalid items
    if (validItems.length === 0) {
      for (const sid of sk.focusSkillIds.slice(0, 2)) {
        const skill = SKILL_MAP[sid];
        const res = skill?.resources[0];
        if (res && validItems.length < 2) {
          validItems.push({
            id: `sp${sk.sprint}_learn_${sid}`,
            kind: "learn",
            refId: res.id,
            skillId: sid,
            title: `Study ${skill.name}: ${res.title}`,
            hours: Math.min(3, Math.max(1, Math.round(sk.learningHoursBudget / 2))),
            doneWhen: `Pass the ${skill.name} proof check (6+/10)`,
            status: "todo",
          });
        }
        const matchingTicket = TICKETS.find(
          (t) =>
            t.skillIds.includes(sid) &&
            !usedTicketIds.has(t.id) &&
            t.level <= 3
        );
        if (matchingTicket) {
          usedTicketIds.add(matchingTicket.id);
          validItems.push({
            id: `sp${sk.sprint}_tk_${matchingTicket.id}`,
            kind: "ticket",
            refId: matchingTicket.id,
            skillId: sid,
            title: `${matchingTicket.id}: ${matchingTicket.title}`,
            hours: Math.max(1, Math.round((matchingTicket.estimatedMinutes / 60) * 2) / 2),
            doneWhen: "All hidden tests pass and PR approved",
            status: "todo",
          });
        }
      }
    }

    // Ensure last 2 sprints contain an Assigned Project item
    if (
      isFinalTwo &&
      chosenProject &&
      !validItems.some((it) => it.kind === "project")
    ) {
      validItems.push({
        id: `sp${sk.sprint}_proj_${chosenProject.id}`,
        kind: "project",
        refId: chosenProject.id,
        skillId: chosenProject.skillIds[0],
        title: `Project: ${chosenProject.title}`,
        hours: Math.max(2, sk.projectHoursBudget || Math.round(hoursPerWeek * 0.5)),
        doneWhen: "Submit GitHub repo & pass Arjun acceptance review",
        status: "todo",
      });
    } else if (validItems.length === 0 && chosenProject) {
      validItems.push({
        id: `sp${sk.sprint}_proj_${chosenProject.id}`,
        kind: "project",
        refId: chosenProject.id,
        skillId: chosenProject.skillIds[0],
        title: `Apply ${chosenProject.title}`,
        hours: Math.max(1, sk.projectHoursBudget || 2),
        doneWhen: "Complete project milestone",
        status: "todo",
      });
    }

    // Enforce strict weekly hour budget in code (never exceed hoursPerWeek)
    const maxHours = Math.min(hoursPerWeek, sk.totalHoursBudget || hoursPerWeek);
    let sumHours = validItems.reduce((acc, it) => acc + it.hours, 0);
    if (sumHours > maxHours && sumHours > 0) {
      const ratio = maxHours / sumHours;
      for (const it of validItems) {
        it.hours = Math.max(0.5, Math.floor(it.hours * ratio * 2) / 2);
      }
      sumHours = validItems.reduce((acc, it) => acc + it.hours, 0);
      while (sumHours > maxHours && validItems.length > 1) {
        const removed = validItems.pop();
        if (removed) sumHours -= removed.hours;
      }
      if (validItems.length === 1 && validItems[0]!.hours > maxHours) {
        validItems[0]!.hours = maxHours;
      }
    }

    const focusNames = sk.focusSkillIds
      .map((id) => SKILL_MAP[id]?.name ?? id)
      .slice(0, 2)
      .join(" & ");

    const defaultGoal =
      sk.focusSkillIds.length === 0 || isFinalTwo
        ? `Practical Application: ${chosenProject?.title ?? "Capstone Project"}`
        : `Build verified confidence in ${focusNames}`;

    return {
      sprint: sk.sprint,
      startDate,
      endDate,
      goal: aiMatch?.goal || defaultGoal,
      focusSkillIds: sk.focusSkillIds,
      items: validItems,
      demoDay: {
        title:
          aiMatch?.demoDay ||
          (isFinalTwo
            ? `Demo Day: Present ${chosenProject?.title ?? "Capstone"}`
            : `Demo Day: Ship ${focusNames || "Sprint"} deliverables`),
        completed: false,
      },
    };
  });
}

export function buildCandidateIdsForRole(roleId: string) {
  const role = ROLE_MAP[roleId];
  const validTicketIds = new Set<string>(TICKETS.map((t) => t.id));
  const validResourceIds = new Set<string>();
  for (const sk of Object.values(SKILL_MAP)) {
    for (const r of sk.resources) validResourceIds.add(r.id);
  }
  const validProjectIds = new Set<string>(
    (role?.projectIdeas ?? []).map((p) => p.id)
  );
  return { validTicketIds, validResourceIds, validProjectIds };
}

export function getTicketTitle(ticketId: string): string {
  const t = TICKET_MAP[ticketId];
  return t ? `${t.id}: ${t.title}` : ticketId;
}
