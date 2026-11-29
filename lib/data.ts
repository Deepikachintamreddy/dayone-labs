import skillsJson from "@/data/skills.json";
import rolesJson from "@/data/roles.json";
import ticketsJson from "@/data/tickets.json";
import examplesJson from "@/data/examples.json";
import insightsJson from "@/data/insights.json";
import prepGuidesJson from "@/data/prep-guides.json";
import demoCacheJson from "@/data/demo-cache.json";
import type {
  ExampleScenario,
  InsightCard,
  PrepGuide,
  Role,
  Skill,
  Ticket,
} from "./types";

export const SKILLS = skillsJson as unknown as Skill[];
export const ROLES = rolesJson as unknown as Role[];
export const TICKETS = ticketsJson as unknown as Ticket[];
export const EXAMPLES = examplesJson as unknown as ExampleScenario[];
export const INSIGHTS = insightsJson as unknown as InsightCard[];
export const PREP_GUIDES = prepGuidesJson as unknown as PrepGuide[];
export const DEMO_CACHE = demoCacheJson as unknown as Record<string, unknown>;

export const SKILL_MAP: Record<string, Skill> = Object.fromEntries(
  SKILLS.map((s) => [s.id, s])
);

export const ROLE_MAP: Record<string, Role> = Object.fromEntries(
  ROLES.map((r) => [r.id, r])
);

export const TICKET_MAP: Record<string, Ticket> = Object.fromEntries(
  TICKETS.map((t) => [t.id, t])
);

export const RESOURCE_IDS: Set<string> = new Set(
  SKILLS.flatMap((s) => s.resources.map((r) => r.id))
);

export function getTeamName(teamId: string): string {
  const role = ROLES.find((r) => r.teamId === teamId);
  return role ? role.teamName : teamId;
}
