"use client";

import {
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import type { SkillGap } from "@/lib/types";

export function SkillRadarChart({ roleGaps }: { roleGaps: SkillGap[] }) {
  const data = roleGaps.slice(0, 8).map((g) => ({
    skill: g.skillName.length > 14 ? `${g.skillName.slice(0, 13)}…` : g.skillName,
    verified: g.verified,
    selfRated: g.selfRated,
    target: g.target,
  }));

  return (
    <div className="h-80 w-full min-w-0 overflow-hidden">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius="64%" data={data}>
          <PolarGrid stroke="#e4e4e7" />
          <PolarAngleAxis
            dataKey="skill"
            tick={{ fill: "#3f3f46", fontSize: 11 }}
          />
          <PolarRadiusAxis
            angle={30}
            domain={[0, 5]}
            tickCount={6}
            tick={{ fill: "#71717a", fontSize: 10 }}
          />
          <Radar
            name="Target Level"
            dataKey="target"
            stroke="#4338ca"
            fill="#4338ca"
            fillOpacity={0.1}
          />
          <Radar
            name="Self-Rated Level"
            dataKey="selfRated"
            stroke="#d97706"
            fill="#d97706"
            fillOpacity={0.18}
          />
          <Radar
            name="Verified Level"
            dataKey="verified"
            stroke="#059669"
            fill="#059669"
            fillOpacity={0.32}
          />
          <Tooltip />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
