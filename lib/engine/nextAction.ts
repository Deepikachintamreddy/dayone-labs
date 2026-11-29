import type {
  NextBestAction,
  Sprint,
  StudentProfile,
} from "@/lib/types";

/**
 * Selects the single highest-priority Next Best Action:
 * 1. Due proof check (learn item in review or sprint item waiting verification)
 * 2. First unfinished item in the current sprint
 * 3. Daily standup if not submitted today
 */
export function nextBestAction(params: {
  profile: StudentProfile | null;
  hasRotationResult: boolean;
  hasPerformanceReview: boolean;
  sprints: Sprint[];
  currentSprintNumber: number;
  lastStandupDate?: string;
  todayIso: string;
}): NextBestAction {
  const {
    profile,
    hasRotationResult,
    hasPerformanceReview,
    sprints,
    currentSprintNumber,
    lastStandupDate,
    todayIso,
  } = params;

  if (!profile) {
    return {
      kind: "rotation",
      title: "Join DayOne Labs",
      description: "Complete your 3-minute onboarding to unlock your workspace.",
      href: "/join",
      ctaLabel: "Join DayOne Labs",
    };
  }

  if (profile.goalRoleId === "not_sure" && !hasRotationResult) {
    return {
      kind: "rotation",
      title: "Start Rotation Week",
      description: "Try short real tickets across top-fit teams to discover your best role.",
      href: "/rotation",
      ctaLabel: "Start Rotation",
    };
  }

  if (sprints.length === 0) {
    if (!hasPerformanceReview) {
      return {
        kind: "review",
        title: "Run Performance Review",
        description: "See where your verified skills stand against your target role.",
        href: "/review",
        ctaLabel: "View Review",
      };
    }
    return {
      kind: "sprint_plan",
      title: "Build Your Sprint Plan",
      description: "Turn your skill gaps into a week-by-week sprint roadmap.",
      href: "/board",
      ctaLabel: "Build Sprint Plan",
    };
  }

  const activeSprint =
    sprints.find((s) => s.sprint === currentSprintNumber) ?? sprints[0];

  if (activeSprint) {
    const dueProof = activeSprint.items.find(
      (it) => it.kind === "learn" && it.status === "in_review"
    );
    if (dueProof) {
      return {
        kind: "proof_check",
        title: `Complete Proof Check: ${dueProof.title}`,
        description: "Answer 2 short questions to verify your learning and level up.",
        href: "/board",
        refId: dueProof.id,
        ctaLabel: "Take Proof Check",
      };
    }

    const nextItem = activeSprint.items.find((it) => it.status !== "done");
    if (nextItem) {
      return {
        kind: "sprint_item",
        title: nextItem.title,
        description: `Sprint ${activeSprint.sprint} • ${nextItem.hours}h • ${nextItem.doneWhen}`,
        href: "/board",
        refId: nextItem.id,
        ctaLabel: nextItem.kind === "ticket" ? "Open Ticket" : "Open Sprint Board",
      };
    }
  }

  const today = todayIso.slice(0, 10);
  if (lastStandupDate?.slice(0, 10) !== today) {
    return {
      kind: "standup",
      title: "Check in at Daily Standup",
      description: "Tell Meera what you shipped and flag any blockers or exam weeks.",
      href: "/channels/standup",
      ctaLabel: "Post Standup",
    };
  }

  return {
    kind: "interview",
    title: "Practice an Interview Question",
    description: "Sharpen your explanations in the Interview Practice Room.",
    href: "/interview",
    ctaLabel: "Practice Now",
  };
}
