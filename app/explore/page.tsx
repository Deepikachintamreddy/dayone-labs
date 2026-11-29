import { WorkspacePlaceholder } from "@/components/layout/WorkspacePlaceholder";

export default function ExplorePage() {
  return (
    <WorkspacePlaceholder
      title="Career Explorer"
      phase="Phase 3 Target"
      description="Explore all 12 tech roles across 9 DayOne Labs teams with deterministic fit rings."
      nextHref="/rotation"
      nextLabel="Go to Rotation"
    />
  );
}
