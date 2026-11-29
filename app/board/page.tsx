"use client";

import { useState } from "react";
import { CheckCircle2, Clock, Code2, Search } from "lucide-react";
import { SKILL_MAP, TICKETS, getTeamName } from "@/lib/data";
import { useDayOneStore } from "@/lib/store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { TicketType } from "@/lib/types";

const TYPE_FILTERS: Array<{ id: "all" | TicketType; label: string }> = [
  { id: "all", label: "All (49)" },
  { id: "python", label: "Python" },
  { id: "sql", label: "SQL" },
  { id: "javascript", label: "JavaScript" },
  { id: "html", label: "HTML/CSS" },
  { id: "written", label: "Written" },
  { id: "design", label: "Design" },
];

export default function BoardPage() {
  const [typeFilter, setTypeFilter] = useState<"all" | TicketType>("all");
  const [query, setQuery] = useState("");
  const ticketEvidence = useDayOneStore((s) => s.ticketEvidence);
  const setOpenTicketId = useDayOneStore((s) => s.setOpenTicketId);

  const filtered = TICKETS.filter((t) => {
    if (typeFilter !== "all" && t.type !== typeFilter) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      return (
        t.id.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.skillIds.some((s) => s.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Badge variant="indigo" className="mb-2">
            Ticket Workbench • Live Browser Tests
          </Badge>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
            Practice Tickets Board
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Open any ticket across 9 DayOne Labs teams, write code or design
            answers, run live automated tests, and get Socratic PR reviews from
            Arjun.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {TYPE_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setTypeFilter(f.id)}
              className={cn(
                "rounded-xl px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                typeFilter === f.id
                  ? "bg-indigo-700 text-white"
                  : "bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-50"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search DL-101, SQL, React..."
            aria-label="Search tickets"
            className="w-full rounded-xl border border-zinc-300 bg-white pl-9 pr-3 py-2 text-xs text-zinc-900"
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((ticket) => {
          const ev = ticketEvidence[ticket.id];
          const passed = ev && ev.score >= 0.7;

          return (
            <Card key={ticket.id} className="flex flex-col justify-between">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="indigo">{ticket.id}</Badge>
                    <Badge variant="outline">{ticket.type.toUpperCase()}</Badge>
                    <span className="text-xs text-zinc-500">
                      {getTeamName(ticket.teamId)}
                    </span>
                  </div>
                  {passed && (
                    <Badge variant="emerald" className="gap-1">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      {Math.round(ev.score * 100)}%
                    </Badge>
                  )}
                </div>
                <CardTitle className="text-base pt-1">{ticket.title}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-zinc-600 line-clamp-2">
                  {ticket.context}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap gap-1">
                    {ticket.skillIds.map((sid) => (
                      <Badge key={sid} variant="default">
                        {SKILL_MAP[sid]?.name ?? sid}
                      </Badge>
                    ))}
                    <Badge variant="outline" className="gap-1">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {ticket.estimatedMinutes}m
                    </Badge>
                  </div>

                  <Button
                    size="sm"
                    onClick={() => setOpenTicketId(ticket.id)}
                    className="gap-1.5"
                  >
                    <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {ev ? "Reopen" : "Open Ticket"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
