import { WorkspacePlaceholder } from "@/components/layout/WorkspacePlaceholder";

export default function ReviewPage() {
  return (
    <WorkspacePlaceholder
      title="Performance Review"
      phase="Phase 4 Target"
      description="Compare verified evidence against self-ratings, view your Hire Readiness, and get your Gap Snapshot."
      nextHref="/board"
      nextLabel="Go to Sprint Board"
    />
  );
}
