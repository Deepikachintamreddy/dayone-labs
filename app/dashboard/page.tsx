import { WorkspacePlaceholder } from "@/components/layout/WorkspacePlaceholder";

export default function DashboardPage() {
  return (
    <WorkspacePlaceholder
      title="Dashboard"
      phase="Phase 6 Target"
      description="Your home view answering Where you stand, Where you're going, and What's next."
      nextHref="/explore"
      nextLabel="Explore 12 Roles"
    />
  );
}
