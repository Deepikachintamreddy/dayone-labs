"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { EXAMPLES, INSIGHTS, ROLE_MAP, SKILLS } from "./data";
import {
  appendXPEvent,
  hireReadiness,
  skillLevels,
  XP_AMOUNTS,
} from "./engine";
import type {
  ChannelMessage,
  ExampleScenario,
  ProjectProgress,
  ProofCheckEvidence,
  ReadinessSnapshot,
  Sprint,
  SprintItemStatus,
  StudentProfile,
  TicketEvidence,
  XPEvent,
} from "./types";

export interface DayOneState {
  profile: StudentProfile | null;
  activeExampleId: ExampleScenario["id"] | null;
  ticketEvidence: Record<string, TicketEvidence>;
  proofChecks: ProofCheckEvidence[];
  rotationEnjoyment: Record<string, { rating: number; note?: string }>;
  rotationSummary: {
    recommendedRoleIds: string[];
    whyYou: string;
    suggestedNextStep: string;
    recommendedSkillIds: string[];
    suggestedAction: string;
    isEarlyEstimate: boolean;
    completedAt: string;
  } | null;
  sprints: Sprint[];
  planVersion: number;
  currentSprintNumber: number;
  pendingReplan: {
    sprints: Sprint[];
    changelog: Array<{ change: string; reason: string }>;
    reason: string;
  } | null;
  xpEvents: XPEvent[];
  activityDates: string[];
  unlockedInsightIds: string[];
  messages: ChannelMessage[];
  readinessHistory: ReadinessSnapshot[];
  projects: ProjectProgress[];
  lastStandupDate?: string;
  promotionInterviewPassed: boolean;
  interviewHighScoresCount: number;
  soundEnabled: boolean;
  pyodideStatus: "idle" | "loading" | "ready" | "error";
  openTicketId: string | null;
  tourStep: number | null;
  lastReviewSummary: {
    existingSkillsLabel: string;
    skillsToDevelop: string[];
    identifiedGap: string;
    recommendedNextStep: string;
    summary: string;
    encouragement: string;
    createdAt: string;
  } | null;

  setProfile: (profile: StudentProfile) => void;
  updateProfile: (patch: Partial<StudentProfile>) => void;
  loadExample: (exampleId: ExampleScenario["id"], withTourSeed?: boolean) => void;
  resetWorkspace: () => void;
  importState: (raw: Partial<DayOneState>) => void;
  recordTicketAttempt: (ev: TicketEvidence) => void;
  recordProofCheck: (pc: ProofCheckEvidence) => void;
  setRotationEnjoyment: (teamId: string, rating: number, note?: string) => void;
  setRotationSummary: (summary: DayOneState["rotationSummary"]) => void;
  setSprints: (sprints: Sprint[], incrementVersion?: boolean) => void;
  setPendingReplan: (replan: DayOneState["pendingReplan"]) => void;
  acceptPendingReplan: () => void;
  updateSprintItemStatus: (
    sprintNumber: number,
    itemId: string,
    status: SprintItemStatus
  ) => void;
  completeSprintDemoDay: (sprintNumber: number) => void;
  addMessage: (msg: Omit<ChannelMessage, "id" | "createdAt">) => void;
  setProjects: (projects: ProjectProgress[]) => void;
  updateProject: (projectId: string, patch: Partial<ProjectProgress>) => void;
  setLastStandupDate: (isoDate: string) => void;
  addRevisionItemToNextSprint: (skillId: string, skillName: string) => void;
  appendProjectToSprint: (projectId: string, title: string, hours: number) => number;
  recordInterviewHighScore: () => void;
  setPromotionPassed: () => void;
  setOpenTicketId: (ticketId: string | null) => void;
  setPyodideStatus: (status: DayOneState["pyodideStatus"]) => void;
  setSoundEnabled: (enabled: boolean) => void;
  setTourStep: (step: number | null) => void;
  setLastReviewSummary: (summary: DayOneState["lastReviewSummary"]) => void;
  maybeUnlockInsight: (seedId: string) => string | null;
}

const initialDataState = {
  profile: null as StudentProfile | null,
  activeExampleId: null as ExampleScenario["id"] | null,
  ticketEvidence: {} as Record<string, TicketEvidence>,
  proofChecks: [] as ProofCheckEvidence[],
  rotationEnjoyment: {} as Record<string, { rating: number; note?: string }>,
  rotationSummary: null as DayOneState["rotationSummary"],
  sprints: [] as Sprint[],
  planVersion: 0,
  currentSprintNumber: 1,
  pendingReplan: null as DayOneState["pendingReplan"],
  xpEvents: [] as XPEvent[],
  activityDates: [] as string[],
  unlockedInsightIds: [] as string[],
  messages: [] as ChannelMessage[],
  readinessHistory: [] as ReadinessSnapshot[],
  projects: [] as ProjectProgress[],
  lastStandupDate: undefined as string | undefined,
  promotionInterviewPassed: false,
  interviewHighScoresCount: 0,
  soundEnabled: false,
  pyodideStatus: "idle" as DayOneState["pyodideStatus"],
  openTicketId: null as string | null,
  tourStep: null as number | null,
  lastReviewSummary: null as DayOneState["lastReviewSummary"],
};

function computeCurrentReadiness(
  profile: StudentProfile | null,
  ticketEvidence: Record<string, TicketEvidence>,
  proofChecks: ProofCheckEvidence[]
): number {
  if (!profile || profile.goalRoleId === "not_sure") return 0;
  const role = ROLE_MAP[profile.goalRoleId];
  if (!role) return 0;
  const levels = skillLevels(
    Object.values(ticketEvidence),
    profile.selfRatings,
    SKILLS.map((s) => s.id),
    proofChecks
  );
  return hireReadiness(levels, role);
}

function deterministicInsightId(seedId: string, roleId?: string): string | null {
  let hash = 0;
  for (let i = 0; i < seedId.length; i++) {
    hash = (hash * 31 + seedId.charCodeAt(i)) >>> 0;
  }
  if (hash % 4 !== 0) return null; // 25% deterministic chance
  const pool = roleId
    ? INSIGHTS.filter((ins) => ins.roleId === roleId)
    : INSIGHTS;
  const candidates = pool.length > 0 ? pool : INSIGHTS;
  return candidates[hash % candidates.length]?.id ?? null;
}

export const useDayOneStore = create<DayOneState>()(
  persist(
    (set, get) => ({
      ...initialDataState,

      setProfile: (profile) =>
        set((state) => {
          const today = new Date().toISOString().slice(0, 10);
          const nextDates = state.activityDates.includes(today)
            ? state.activityDates
            : [...state.activityDates, today];
          return {
            profile,
            activityDates: nextDates,
            readinessHistory:
              state.readinessHistory.length === 0
                ? [{ date: today, readiness: 0, label: "Joined DayOne Labs" }]
                : state.readinessHistory,
          };
        }),

      updateProfile: (patch) =>
        set((state) => {
          if (!state.profile) return state;
          const updated = { ...state.profile, ...patch };
          const readiness = computeCurrentReadiness(
            updated,
            state.ticketEvidence,
            state.proofChecks
          );
          const today = new Date().toISOString().slice(0, 10);
          return {
            profile: updated,
            readinessHistory: [
              ...state.readinessHistory.slice(-29),
              { date: today, readiness },
            ],
          };
        }),

      loadExample: (exampleId, withTourSeed = false) => {
        const example = EXAMPLES.find((e) => e.id === exampleId);
        if (!example) return;
        const nowIso = new Date().toISOString();
        const today = nowIso.slice(0, 10);
        const profile: StudentProfile = {
          ...example.profile,
          id: `student_${exampleId}`,
          createdAt: nowIso,
        };
        const evidenceMap: Record<string, TicketEvidence> = {};
        const xpEvents: XPEvent[] = [];
        if (withTourSeed && example.tourSeed) {
          for (const ev of example.tourSeed.ticketEvidence) {
            evidenceMap[ev.ticketId] = ev;
          }
        }
        set({
          ...initialDataState,
          profile,
          activeExampleId: exampleId,
          ticketEvidence: evidenceMap,
          proofChecks: withTourSeed && example.tourSeed ? example.tourSeed.proofChecks : [],
          rotationEnjoyment:
            withTourSeed && example.tourSeed ? example.tourSeed.rotationEnjoyment : {},
          xpEvents,
          activityDates: [today],
          readinessHistory: [{ date: today, readiness: 0, label: "Joined DayOne Labs" }],
        });
      },

      resetWorkspace: () => set({ ...initialDataState }),

      importState: (raw) =>
        set((state) => ({
          ...state,
          ...raw,
          openTicketId: null,
          tourStep: null,
        })),

      recordTicketAttempt: (ev) =>
        set((state) => {
          const today = new Date().toISOString().slice(0, 10);
          const prev = state.ticketEvidence[ev.ticketId];
          const updatedEv: TicketEvidence = {
            ...ev,
            attempts: (prev?.attempts ?? 0) + 1,
          };
          const nextEvidence = {
            ...state.ticketEvidence,
            [ev.ticketId]: updatedEv,
          };

          let nextXp = state.xpEvents;
          if (ev.score >= 0.7) {
            nextXp = appendXPEvent(nextXp, {
              key: `ticket_passed_${ev.ticketId}`,
              type: "ticket_passed",
              amount: XP_AMOUNTS.ticket_passed,
              label: `Passed ticket ${ev.ticketId}`,
            });
            if (ev.firstTryApproved) {
              nextXp = appendXPEvent(nextXp, {
                key: `first_try_${ev.ticketId}`,
                type: "first_try_bonus",
                amount: XP_AMOUNTS.first_try_bonus,
                label: `First-review approval on ${ev.ticketId}`,
              });
            }
            for (const sid of ev.skillIds) {
              const selfRated = state.profile?.selfRatings[sid] ?? 0;
              if (ev.level > selfRated) {
                nextXp = appendXPEvent(nextXp, {
                  key: `hidden_strength_${sid}`,
                  type: "hidden_strength",
                  amount: XP_AMOUNTS.hidden_strength,
                  label: `Hidden strength discovered in ${sid}`,
                });
              }
            }
          } else {
            nextXp = appendXPEvent(nextXp, {
              key: `effort_${ev.ticketId}_${updatedEv.attempts}`,
              type: "attempt_effort",
              amount: XP_AMOUNTS.attempt_effort,
              label: `Practiced ticket ${ev.ticketId}`,
            });
          }

          const nextDates = state.activityDates.includes(today)
            ? state.activityDates
            : [...state.activityDates, today];

          const readiness = computeCurrentReadiness(
            state.profile,
            nextEvidence,
            state.proofChecks
          );

          return {
            ticketEvidence: nextEvidence,
            xpEvents: nextXp,
            activityDates: nextDates,
            readinessHistory: [
              ...state.readinessHistory.slice(-29),
              { date: today, readiness, label: `Ticket ${ev.ticketId}` },
            ],
          };
        }),

      recordProofCheck: (pc) =>
        set((state) => {
          const today = new Date().toISOString().slice(0, 10);
          const nextChecks = [...state.proofChecks, pc];
          let nextXp = state.xpEvents;
          if (pc.passed) {
            nextXp = appendXPEvent(nextXp, {
              key: `proof_pass_${pc.skillId}_${pc.levelAchieved}`,
              type: "proof_check_passed",
              amount: XP_AMOUNTS.proof_check_passed,
              label: `Verified ${pc.skillId} level ${pc.levelAchieved}`,
            });
          } else {
            nextXp = appendXPEvent(nextXp, {
              key: `proof_try_${pc.skillId}_${nextChecks.length}`,
              type: "attempt_effort",
              amount: XP_AMOUNTS.attempt_effort,
              label: `Attempted proof check for ${pc.skillId}`,
            });
          }
          const readiness = computeCurrentReadiness(
            state.profile,
            state.ticketEvidence,
            nextChecks
          );
          return {
            proofChecks: nextChecks,
            xpEvents: nextXp,
            activityDates: state.activityDates.includes(today)
              ? state.activityDates
              : [...state.activityDates, today],
            readinessHistory: [
              ...state.readinessHistory.slice(-29),
              { date: today, readiness, label: `Proof check: ${pc.skillId}` },
            ],
          };
        }),

      setRotationEnjoyment: (teamId, rating, note) =>
        set((state) => ({
          rotationEnjoyment: {
            ...state.rotationEnjoyment,
            [teamId]: { rating, note },
          },
        })),

      setRotationSummary: (rotationSummary) => set({ rotationSummary }),

      setSprints: (sprints, incrementVersion = true) =>
        set((state) => ({
          sprints,
          planVersion: incrementVersion ? state.planVersion + 1 : state.planVersion,
        })),

      setPendingReplan: (pendingReplan) => set({ pendingReplan }),

      acceptPendingReplan: () =>
        set((state) => {
          if (!state.pendingReplan) return state;
          return {
            sprints: state.pendingReplan.sprints,
            planVersion: state.planVersion + 1,
            pendingReplan: null,
          };
        }),

      updateSprintItemStatus: (sprintNumber, itemId, status) =>
        set((state) => {
          const today = new Date().toISOString().slice(0, 10);
          const sprints = state.sprints.map((sp) => {
            if (sp.sprint !== sprintNumber) return sp;
            return {
              ...sp,
              items: sp.items.map((it) =>
                it.id === itemId
                  ? {
                      ...it,
                      status,
                      completedAt:
                        status === "done" ? new Date().toISOString() : it.completedAt,
                    }
                  : it
              ),
            };
          });
          return {
            sprints,
            activityDates:
              status === "done" && !state.activityDates.includes(today)
                ? [...state.activityDates, today]
                : state.activityDates,
          };
        }),

      completeSprintDemoDay: (sprintNumber) =>
        set((state) => {
          const sprints = state.sprints.map((sp) =>
            sp.sprint === sprintNumber
              ? {
                  ...sp,
                  demoDay: {
                    ...sp.demoDay,
                    completed: true,
                    completedAt: new Date().toISOString(),
                  },
                }
              : sp
          );
          const xpEvents = appendXPEvent(state.xpEvents, {
            key: `demo_day_${sprintNumber}`,
            type: "demo_day",
            amount: XP_AMOUNTS.demo_day,
            label: `Completed Sprint ${sprintNumber} Demo Day`,
          });
          return {
            sprints,
            xpEvents,
            currentSprintNumber: Math.min(sprints.length, sprintNumber + 1),
          };
        }),

      addMessage: (msg) =>
        set((state) => ({
          messages: [
            ...state.messages,
            {
              ...msg,
              id: `msg_${Date.now()}_${state.messages.length}`,
              createdAt: new Date().toISOString(),
            },
          ],
        })),

      setProjects: (projects) => set({ projects }),

      updateProject: (projectId, patch) =>
        set((state) => {
          const projects = state.projects.map((p) =>
            p.projectId === projectId ? { ...p, ...patch } : p
          );
          let xpEvents = state.xpEvents;
          if (patch.status === "approved") {
            xpEvents = appendXPEvent(xpEvents, {
              key: `project_approved_${projectId}`,
              type: "project_approved",
              amount: XP_AMOUNTS.project_approved,
              label: `Project approved: ${projectId}`,
            });
          }
          return { projects, xpEvents };
        }),

      setLastStandupDate: (lastStandupDate) => set({ lastStandupDate }),

      addRevisionItemToNextSprint: (skillId, skillName) =>
        set((state) => {
          if (state.sprints.length === 0) return state;
          const targetSprintNum = Math.min(
            state.sprints.length,
            state.currentSprintNumber + 1
          );
          const sprints = state.sprints.map((sp) => {
            if (sp.sprint !== targetSprintNum) return sp;
            if (sp.items.some((it) => it.id === `rev_${skillId}_${sp.sprint}`)) {
              return sp;
            }
            return {
              ...sp,
              items: [
                ...sp.items,
                {
                  id: `rev_${skillId}_${sp.sprint}`,
                  kind: "learn" as const,
                  refId: `res_${skillId}`,
                  skillId,
                  title: `Revise ${skillName} & retry proof check`,
                  hours: 1.5,
                  doneWhen: `Pass ${skillName} proof check (6+/10)`,
                  status: "todo" as const,
                },
              ],
            };
          });
          return { sprints };
        }),

      appendProjectToSprint: (projectId, title, hours) => {
        const state = get();
        if (state.sprints.length === 0) return 0;
        const budget = state.profile?.hoursPerWeek ?? 10;
        const target =
          state.sprints.find((sp) => {
            const used = sp.items.reduce((s, it) => s + it.hours, 0);
            return sp.sprint >= state.currentSprintNumber && used + 2 <= budget;
          }) ?? state.sprints[state.sprints.length - 1]!;

        const sprints = state.sprints.map((sp) => {
          if (sp.sprint !== target.sprint) return sp;
          if (sp.items.some((it) => it.refId === projectId)) return sp;
          return {
            ...sp,
            items: [
              ...sp.items,
              {
                id: `proj_sprint_${projectId}`,
                kind: "project" as const,
                refId: projectId,
                title: `Project: ${title}`,
                hours: Math.min(hours, Math.max(2, budget)),
                doneWhen: "Submit GitHub repo & pass Arjun review",
                status: "todo" as const,
              },
            ],
          };
        });
        set({ sprints });
        return target.sprint;
      },

      recordInterviewHighScore: () =>
        set((state) => ({
          interviewHighScoresCount: state.interviewHighScoresCount + 1,
          xpEvents: appendXPEvent(state.xpEvents, {
            key: `interview_good_${state.interviewHighScoresCount + 1}`,
            type: "interview_good",
            amount: XP_AMOUNTS.interview_good,
            label: "Strong interview practice answer (7+/10)",
          }),
        })),

      setPromotionPassed: () => set({ promotionInterviewPassed: true }),

      setOpenTicketId: (openTicketId) => set({ openTicketId }),

      setPyodideStatus: (pyodideStatus) => set({ pyodideStatus }),

      setSoundEnabled: (soundEnabled) => set({ soundEnabled }),

      setTourStep: (tourStep) => set({ tourStep }),

      setLastReviewSummary: (lastReviewSummary) => set({ lastReviewSummary }),

      maybeUnlockInsight: (seedId) => {
        const state = get();
        const roleId =
          state.profile?.goalRoleId && state.profile.goalRoleId !== "not_sure"
            ? state.profile.goalRoleId
            : undefined;
        const unlocked = deterministicInsightId(seedId, roleId);
        if (unlocked && !state.unlockedInsightIds.includes(unlocked)) {
          set({
            unlockedInsightIds: [...state.unlockedInsightIds, unlocked],
          });
          return unlocked;
        }
        return null;
      },
    }),
    {
      name: "dayone-workspace-v1",
      partialize: (state) => ({
        profile: state.profile,
        activeExampleId: state.activeExampleId,
        ticketEvidence: state.ticketEvidence,
        proofChecks: state.proofChecks,
        rotationEnjoyment: state.rotationEnjoyment,
        rotationSummary: state.rotationSummary,
        sprints: state.sprints,
        planVersion: state.planVersion,
        currentSprintNumber: state.currentSprintNumber,
        pendingReplan: state.pendingReplan,
        xpEvents: state.xpEvents,
        activityDates: state.activityDates,
        unlockedInsightIds: state.unlockedInsightIds,
        messages: state.messages,
        readinessHistory: state.readinessHistory,
        projects: state.projects,
        lastStandupDate: state.lastStandupDate,
        promotionInterviewPassed: state.promotionInterviewPassed,
        interviewHighScoresCount: state.interviewHighScoresCount,
        soundEnabled: state.soundEnabled,
        lastReviewSummary: state.lastReviewSummary,
      }),
    }
  )
);
