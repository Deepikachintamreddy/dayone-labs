import { WorkspacePlaceholder } from "@/components/layout/WorkspacePlaceholder";

export default function ProjectsPage() {
  return (
    <WorkspacePlaceholder
      title="Assigned Projects"
      phase="Phase 8 Target"
      description="Three tailored projects (confidence builder, gap closer, stretch) reviewed against acceptance criteria by Arjun."
      nextHref="/interview"
      nextLabel="Go to Interview Room"
    />
  );
}
