export type SkillCategory =
  | "programming"
  | "cs_core"
  | "math"
  | "data"
  | "ml"
  | "web_frontend"
  | "web_backend"
  | "devops"
  | "cloud"
  | "security"
  | "mobile"
  | "product"
  | "soft";

export type InterestTag =
  | "ai"
  | "problem_solving"
  | "design"
  | "building_products"
  | "data"
  | "math"
  | "security"
  | "infrastructure"
  | "mobile"
  | "people"
  | "business";

export type ResourceType = "doc" | "course" | "video" | "practice";

export interface SkillResource {
  id: string;
  title: string;
  url: string;
  type: ResourceType;
  free: true;
}

export interface Skill {
  id: string;
  name: string;
  category: SkillCategory;
  prerequisites: string[];
  hoursPerLevel: number;
  resources: SkillResource[];
}

export type TeamId =
  | "ai"
  | "data"
  | "web_platform"
  | "core_engineering"
  | "data_platform"
  | "cloud"
  | "security"
  | "mobile"
  | "product";

export interface RoleSkillRequirement {
  skillId: string;
  targetLevel: 1 | 2 | 3 | 4 | 5;
  weight: 1 | 2 | 3;
}

export interface ProjectIdea {
  id: string;
  title: string;
  level: "beginner" | "intermediate" | "advanced";
  skillIds: string[];
  description: string;
  acceptanceCriteria: string[];
  estimatedHours: number;
}

export interface Role {
  id: string;
  teamId: TeamId;
  teamName: string;
  title: string;
  summary: string;
  dayInLife: [string, string, string];
  interestTags: InterestTag[];
  skills: RoleSkillRequirement[];
  entryTitlesIndia: string[];
  projectIdeas: ProjectIdea[];
  interviewTopics: string[];
}

export type TicketType =
  | "python"
  | "sql"
  | "javascript"
  | "html"
  | "written"
  | "design";

export interface PythonHiddenTests {
  kind: "python";
  asserts: string[];
}

export interface SqlHiddenTests {
  kind: "sql";
  schemaSql: string;
  seedSql: string;
  ordered?: boolean;
  expectedColumns: string[];
  expectedRows: Array<Array<string | number | null>>;
}

export interface JsTestCase {
  name: string;
  args: unknown[];
  expected: unknown;
}

export interface JsHiddenTests {
  kind: "javascript";
  functionName: string;
  cases: JsTestCase[];
}

export interface HtmlDomCheck {
  name: string;
  selector: string;
  check: "exists" | "text_includes" | "has_class" | "attr_equals" | "style_equals" | "count_min";
  attr?: string;
  styleProp?: string;
  value?: string | number;
}

export interface HtmlHiddenTests {
  kind: "html";
  checks: HtmlDomCheck[];
}

export interface WrittenHiddenTests {
  kind: "written" | "design";
  requiredKeywords: string[];
  minWords: number;
}

export type TicketHiddenTests =
  | PythonHiddenTests
  | SqlHiddenTests
  | JsHiddenTests
  | HtmlHiddenTests
  | WrittenHiddenTests;

export interface Ticket {
  id: string;
  teamId: TeamId;
  skillIds: string[];
  level: 1 | 2 | 3 | 4 | 5;
  type: TicketType;
  title: string;
  context: string;
  starterCode: string;
  hiddenTests: TicketHiddenTests;
  referenceSolution: string;
  rubric?: string[];
  estimatedMinutes: number;
  conceptTags: string[];
}

export interface StudentProfile {
  id: string;
  name: string;
  degree: string;
  branch: string;
  year: string;
  college?: string;
  experienceLevel: "beginner" | "intermediate" | "advanced";
  selfRatings: Record<string, number>;
  interestTags: InterestTag[];
  goalRoleId: string | "not_sure";
  hoursPerWeek: number;
  targetWeeks: number;
  avatarColor: string;
  examMode: boolean;
  examModeSince?: string;
  createdAt: string;
}

export interface TicketEvidence {
  ticketId: string;
  skillIds: string[];
  level: number;
  passedTests: number;
  totalTests: number;
  hintsUsed: number;
  score: number;
  verdict?: "approved" | "changes_requested";
  attempts: number;
  firstTryApproved?: boolean;
  passedAt?: string;
  lastAttemptAt: string;
}

export interface ProofCheckEvidence {
  skillId: string;
  levelAchieved: number;
  averageScore: number;
  passed: boolean;
  checkedAt: string;
}

export type SkillLevelMap = Record<
  string,
  {
    skillId: string;
    verifiedLevel: number;
    selfLevel: number;
    effectiveLevel: number;
    unverified: boolean;
    evidenceCount: number;
  }
>;

export interface FitResult {
  roleId: string;
  score: number;
  interestScore: number;
  skillScore: number;
  educationScore: number;
  reasons: string[];
}

export type GapClass = "strength" | "developing" | "missing";

export interface SkillGap {
  skillId: string;
  skillName: string;
  current: number;
  verified: number;
  selfRated: number;
  target: number;
  gap: number;
  weight: number;
  priority: number;
  estimatedHours: number;
  classification: GapClass;
  unverified: boolean;
}

export type SprintItemKind = "ticket" | "learn" | "project";
export type SprintItemStatus = "todo" | "in_progress" | "in_review" | "done";

export interface SprintItem {
  id: string;
  kind: SprintItemKind;
  refId: string;
  skillId?: string;
  title: string;
  hours: number;
  doneWhen: string;
  status: SprintItemStatus;
  completedAt?: string;
}

export interface Sprint {
  sprint: number;
  startDate: string;
  endDate: string;
  goal: string;
  focusSkillIds: string[];
  items: SprintItem[];
  demoDay: {
    title: string;
    completed: boolean;
    completedAt?: string;
  };
}

export interface SprintSkeleton {
  sprint: number;
  focusSkillIds: string[];
  learningHoursBudget: number;
  projectHoursBudget: number;
  totalHoursBudget: number;
}

export interface SprintPlanResult {
  feasible: boolean;
  totalRequiredHours: number;
  availableHours: number;
  sprints: SprintSkeleton[];
  deferredSkills: string[];
  suggestedWeeks: number;
  suggestedHoursPerWeek: number;
  orderedSkills: string[];
}

export interface PhaseGroup {
  phase: number;
  timeline: string;
  learningFocus: string;
  suggestedActivity: string;
  sprintNumbers: number[];
}

export type CareerLadderTier = "Intern" | "Junior" | "Associate" | "Full";

export type BadgeId =
  | "first_pr"
  | "hidden_strength"
  | "comeback"
  | "sprint_finisher"
  | "halfway_there"
  | "promotion"
  | "interview_ready";

export interface XPEvent {
  id: string;
  key: string;
  type:
    | "ticket_passed"
    | "first_try_bonus"
    | "proof_check_passed"
    | "attempt_effort"
    | "demo_day"
    | "hidden_strength"
    | "project_approved"
    | "comeback"
    | "interview_good";
  amount: number;
  label: string;
  createdAt: string;
}

export interface NextBestAction {
  kind: "proof_check" | "sprint_item" | "standup" | "rotation" | "review" | "sprint_plan" | "interview";
  title: string;
  description: string;
  href: string;
  refId?: string;
  ctaLabel: string;
}

export type PersonaId = "meera" | "arjun" | "riya";

export interface ChannelMessage {
  id: string;
  channel: "welcome" | "my-team" | "standup" | "kudos";
  sender: PersonaId | "student" | "system";
  senderName: string;
  text: string;
  createdAt: string;
  meta?: Record<string, unknown>;
}

export interface ReadinessSnapshot {
  date: string;
  readiness: number;
  label?: string;
}

export interface ProjectProgress {
  projectId: string;
  slot: "confidence" | "gap_closer" | "stretch";
  title: string;
  whyForYou: string;
  skillsCovered: string[];
  gapsClosed: string[];
  steps: string[];
  acceptanceCriteria: string[];
  estimatedHours: number;
  status: "not_started" | "building" | "submitted" | "approved";
  repoUrl?: string;
  description?: string;
  reviewFeedback?: {
    verdict: "approved" | "changes_requested";
    metCriteria: string[];
    missingCriteria: string[];
    nextImprovement: string;
    resumeBullets?: string[];
  };
}

export interface InsightCard {
  id: string;
  roleId: string;
  title: string;
  body: string;
  unlockedAt?: string;
}

export interface PrepGuide {
  roleId: string;
  roundsIndia: string[];
  top10Topics: string[];
  resourceIds: string[];
}

export interface ExampleScenario {
  id: "example_1" | "example_2" | "example_3";
  label: string;
  description: string;
  profile: Omit<StudentProfile, "id" | "createdAt">;
  startRoute: string;
  tourSeed?: {
    ticketEvidence: TicketEvidence[];
    proofChecks: ProofCheckEvidence[];
    rotationEnjoyment: Record<string, { rating: number; note?: string }>;
  };
}

export interface AuditPayload {
  usedFallback: boolean;
  source: "gemini" | "cache" | "demo-cache" | "fallback";
  model: string;
  auditInputs: Array<{ label: string; value: string }>;
  timestamp: string;
}

export interface TestCaseResult {
  name: string;
  passed: boolean;
  message: string;
}

export interface RunnerResult {
  passed: number;
  total: number;
  results: TestCaseResult[];
  stdout: string;
  error?: string;
}
