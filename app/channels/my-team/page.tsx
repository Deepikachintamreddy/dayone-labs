"use client";

import Link from "next/link";
import { Users } from "lucide-react";
import { ROLE_MAP, ROLES } from "@/lib/data";
import { useDayOneStore } from "@/lib/store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PersonaAvatar } from "@/components/ai/PersonaAvatar";

export default function MyTeamChannelPage() {
  const profile = useDayOneStore((s) => s.profile);
  const sprints = useDayOneStore((s) => s.sprints);
  const ticketEvidence = useDayOneStore((s) => s.ticketEvidence);

  const role =
    profile && profile.goalRoleId !== "not_sure" && ROLE_MAP[profile.goalRoleId]
      ? ROLE_MAP[profile.goalRoleId]!
      : ROLES[0]!;

  const passed = Object.values(ticketEvidence).filter((e) => e.score >= 0.7);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
              #my-team
            </h1>
            <Badge variant="indigo" className="gap-1">
              <Users className="h-3.5 w-3.5" />
              {role.teamName}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-zinc-600">
            Team updates, sprint focus, and recent PR approvals for {role.title}.
          </p>
        </div>

        <Link href="/board">
          <Button size="sm">Open Board</Button>
        </Link>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Your {role.teamName} Crew</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-3">
          <div className="flex items-center gap-2.5 rounded-xl bg-zinc-50 p-3 text-xs">
            <PersonaAvatar persona="meera" size="sm" />
            <div>
              <div className="font-semibold text-zinc-900">Meera</div>
              <div className="text-zinc-500">Engineering Manager</div>
            </div>
          </div>
          <div className="flex items-center gap-2.5 rounded-xl bg-zinc-50 p-3 text-xs">
            <PersonaAvatar persona="arjun" size="sm" />
            <div>
              <div className="font-semibold text-zinc-900">Arjun</div>
              <div className="text-zinc-500">Senior Engineer</div>
            </div>
          </div>
          <div className="flex items-center gap-2.5 rounded-xl bg-zinc-50 p-3 text-xs">
            <PersonaAvatar persona="riya" size="sm" />
            <div>
              <div className="font-semibold text-zinc-900">Riya</div>
              <div className="text-zinc-500">Talent Partner</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Recent Team Activity</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-zinc-700">
          {sprints[0] && (
            <p>
              <strong>Active Sprint Goal:</strong> {sprints[0].goal}
            </p>
          )}
          <p>
            <strong>Verified Tickets Shipped:</strong>{" "}
            {passed.length > 0
              ? passed.map((p) => p.ticketId).join(", ")
              : "None shipped yet — pick up your first ticket on the Board!"}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
