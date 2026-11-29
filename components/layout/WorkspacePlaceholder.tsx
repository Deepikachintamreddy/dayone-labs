"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useDayOneStore } from "@/lib/store";

export function WorkspacePlaceholder({
  title,
  phase,
  description,
  nextHref,
  nextLabel,
}: {
  title: string;
  phase: string;
  description: string;
  nextHref: string;
  nextLabel: string;
}) {
  const profile = useDayOneStore((s) => s.profile);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Badge variant="indigo" className="mb-2">
            {phase}
          </Badge>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
            {title}
          </h1>
          <p className="mt-1 text-sm text-zinc-600">{description}</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {profile
              ? `Signed in locally as ${profile.name} (${profile.degree} ${profile.branch})`
              : "No student profile loaded yet"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-zinc-600">
            {profile
              ? `Goal: ${profile.goalRoleId === "not_sure" ? "Not sure yet (Rotation recommended)" : profile.goalRoleId} • Budget: ${profile.hoursPerWeek}h/week for ${profile.targetWeeks} weeks.`
              : "Start from the landing page with Try Example 1/2/3 or complete the joining form."}
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href={nextHref}>
              <Button className="gap-2">
                {nextLabel}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
            <Link href="/">
              <Button variant="outline">Back to Landing</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
