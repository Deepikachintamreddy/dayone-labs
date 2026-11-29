import { WorkspacePlaceholder } from "@/components/layout/WorkspacePlaceholder";

export default function BoardPage() {
  return (
    <WorkspacePlaceholder
      title="Sprint Plan & Board"
      phase="Phase 5 Target"
      description="Your week-by-week Sprint Plan, Plan at a glance table, Kanban columns, and proof checks."
      nextHref="/projects"
      nextLabel="Go to Projects"
    />
  );
}
