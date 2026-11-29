import { WorkspacePlaceholder } from "@/components/layout/WorkspacePlaceholder";

export default async function ChannelPage({
  params,
}: {
  params: Promise<{ channel: string }>;
}) {
  const { channel } = await params;
  return (
    <WorkspacePlaceholder
      title={`#${channel}`}
      phase={
        channel === "welcome"
          ? "Phase 1 Target"
          : channel === "standup"
          ? "Phase 6 Target"
          : channel === "kudos"
          ? "Phase 7 Target"
          : "Workspace Channel"
      }
      description={`Channel feed for #${channel} at DayOne Labs.`}
      nextHref="/dashboard"
      nextLabel="Back to Dashboard"
    />
  );
}
