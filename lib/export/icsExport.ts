"use client";

import type { Sprint } from "@/lib/types";

function formatIcsDate(dateIso: string, hour: number): string {
  const clean = dateIso.slice(0, 10).replace(/-/g, "");
  const hh = String(hour).padStart(2, "0");
  return `${clean}T${hh}0000`;
}

function addDays(dateIso: string, days: number): string {
  const d = new Date(`${dateIso.slice(0, 10)}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Generates an .ics calendar spreading sprint items across each sprint week by hours.
 */
export function buildSprintIcs(sprints: Sprint[], roleTitle: string): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//DayOne Labs//Sprint Roadmap//EN",
    "CALSCALE:GREGORIAN",
  ];

  for (const sp of sprints) {
    sp.items.forEach((it, idx) => {
      const dayOffset = Math.min(6, idx * 2);
      const dayIso = addDays(sp.startDate, dayOffset);
      const durHours = Math.max(1, Math.min(4, Math.ceil(it.hours)));
      lines.push(
        "BEGIN:VEVENT",
        `UID:dayone-sp${sp.sprint}-${it.id}@dayone.local`,
        `DTSTAMP:${formatIcsDate(sp.startDate, 9)}Z`,
        `DTSTART:${formatIcsDate(dayIso, 18)}`,
        `DTEND:${formatIcsDate(dayIso, 18 + durHours)}`,
        `SUMMARY:[DayOne Sprint ${sp.sprint}] ${it.title}`,
        `DESCRIPTION:${roleTitle} — ${it.doneWhen} (${it.hours}h)`,
        "END:VEVENT"
      );
    });
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export function downloadSprintIcs(sprints: Sprint[], roleTitle: string): void {
  if (typeof document === "undefined" || sprints.length === 0) return;
  const content = buildSprintIcs(sprints, roleTitle);
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "dayone-sprint-plan.ics";
  a.click();
  URL.revokeObjectURL(url);
}
