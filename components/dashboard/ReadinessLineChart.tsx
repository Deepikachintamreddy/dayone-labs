"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ReadinessSnapshot } from "@/lib/types";

export function ReadinessLineChart({
  history,
}: {
  history: ReadinessSnapshot[];
}) {
  const data =
    history.length > 0
      ? history.map((h, i) => ({
          step: h.label ?? `Day ${i + 1}`,
          readiness: h.readiness,
        }))
      : [{ step: "Joined", readiness: 0 }];

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, left: -16, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
          <XAxis dataKey="step" tick={{ fontSize: 11, fill: "#71717a" }} />
          <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "#71717a" }} />
          <Tooltip />
          <Line
            type="monotone"
            dataKey="readiness"
            stroke="#4338ca"
            strokeWidth={2.5}
            dot={{ r: 4, fill: "#4338ca" }}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
