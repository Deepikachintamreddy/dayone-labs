"use client";

import type { Sprint } from "@/lib/types";

export function JourneyMapSvg({
  initials,
  avatarColor,
  targetRoleTitle,
  sprints,
}: {
  initials: string;
  avatarColor: string;
  targetRoleTitle: string;
  sprints: Sprint[];
}) {
  const totalItems = sprints.reduce((s, sp) => s + sp.items.length, 0);
  const doneItems = sprints.reduce(
    (s, sp) => s + sp.items.filter((i) => i.status === "done").length,
    0
  );
  const progress = totalItems > 0 ? doneItems / totalItems : 0;

  const startX = 48;
  const endX = 652;
  const lineY = 76;
  const avatarX = startX + progress * (endX - startX);

  const landmarkIndices =
    sprints.length <= 4
      ? sprints.slice(0, Math.max(0, sprints.length - 1)).map((_, i) => i)
      : [0, Math.floor(sprints.length / 3), Math.floor((2 * sprints.length) / 3)];

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox="0 0 700 132"
        className="w-full min-w-[480px] h-32"
        role="img"
        aria-label={`Career journey progress from Today to ${targetRoleTitle}: ${Math.round(progress * 100)}% complete`}
      >
        {/* Base Track */}
        <line
          x1={startX}
          y1={lineY}
          x2={endX}
          y2={lineY}
          stroke="#e4e4e7"
          strokeWidth="6"
          strokeLinecap="round"
        />
        {/* Active Progress */}
        <line
          x1={startX}
          y1={lineY}
          x2={avatarX}
          y2={lineY}
          stroke="#4338ca"
          strokeWidth="6"
          strokeLinecap="round"
        />

        {/* Today Start Node */}
        <circle cx={startX} cy={lineY} r="9" fill="#059669" />
        <text
          x={startX}
          y={lineY + 26}
          textAnchor="middle"
          className="fill-zinc-700 text-[11px] font-semibold"
        >
          Today
        </text>

        {/* Demo Day Landmarks */}
        {landmarkIndices.map((idx) => {
          const sp = sprints[idx];
          if (!sp) return null;
          const ratio =
            sprints.length <= 1 ? 0.5 : (idx + 1) / (sprints.length + 0.5);
          const lx = startX + ratio * (endX - startX);
          return (
            <g key={sp.sprint}>
              <circle
                cx={lx}
                cy={lineY}
                r="7"
                fill={sp.demoDay.completed ? "#059669" : "#ffffff"}
                stroke={sp.demoDay.completed ? "#059669" : "#a1a1aa"}
                strokeWidth="3"
              />
              <text
                x={lx}
                y={lineY + 26}
                textAnchor="middle"
                className="fill-zinc-500 text-[10px] font-medium"
              >
                Demo {sp.sprint}
              </text>
            </g>
          );
        })}

        {/* Target Role Destination */}
        <circle cx={endX} cy={lineY} r="10" fill="#d97706" />
        <text
          x={endX}
          y={lineY + 26}
          textAnchor="end"
          className="fill-zinc-900 text-[11px] font-bold"
        >
          {targetRoleTitle}
        </text>

        {/* Moving Student Avatar Marker */}
        <g transform={`translate(${avatarX}, ${lineY - 30})`}>
          <circle cx="0" cy="0" r="16" fill={avatarColor || "#4f46e5"} stroke="#ffffff" strokeWidth="3" />
          <text
            x="0"
            y="4"
            textAnchor="middle"
            className="fill-white text-[11px] font-bold"
          >
            {initials}
          </text>
          <polygon points="-5,15 5,15 0,22" fill={avatarColor || "#4f46e5"} />
        </g>
      </svg>
    </div>
  );
}
