"use client";

import Link from "next/link";
import { HeartHandshake, Sparkles } from "lucide-react";
import { useDayOneStore } from "@/lib/store";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PersonaAvatar } from "@/components/ai/PersonaAvatar";

export default function KudosChannelPage() {
  const profile = useDayOneStore((s) => s.profile);
  const messages = useDayOneStore((s) => s.messages);

  const kudosFeed = messages.filter((m) => m.channel === "kudos");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
              #kudos
            </h1>
            <Badge variant="emerald" className="gap-1">
              <HeartHandshake className="h-3.5 w-3.5" />
              Team Shoutouts
            </Badge>
          </div>
          <p className="mt-1 text-sm text-zinc-600">
            Specific recognition from Meera, Arjun, and Riya whenever you ship
            verified work.
          </p>
        </div>

        <Link href="/board">
          <Button variant="outline" size="sm">
            Go to Sprint Board
          </Button>
        </Link>
      </div>

      {!profile ? (
        <Card>
          <CardContent className="py-10 text-center space-y-3">
            <p className="text-sm text-zinc-600">
              Join DayOne Labs to earn kudos on your shipped tickets and projects.
            </p>
            <Link href="/join">
              <Button>Join DayOne Labs</Button>
            </Link>
          </CardContent>
        </Card>
      ) : kudosFeed.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-10 text-center space-y-3">
            <Sparkles className="mx-auto h-6 w-6 text-amber-500" />
            <p className="text-sm text-zinc-600">
              No shoutouts yet—pass a ticket on the Sprint Board or complete a
              Demo Day to earn your first kudos!
            </p>
            <Link href="/board">
              <Button size="sm">Open Board</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {kudosFeed.map((m) => (
            <Card key={m.id} className="border-emerald-200 bg-emerald-50/30">
              <CardContent className="flex items-start gap-3 pt-5">
                <PersonaAvatar
                  persona={
                    m.sender === "arjun" || m.sender === "riya"
                      ? m.sender
                      : "meera"
                  }
                />
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-zinc-950">
                      {m.senderName}
                    </span>
                    <span className="text-[11px] text-zinc-500">
                      {m.createdAt.slice(0, 10)}
                    </span>
                  </div>
                  <p className="text-sm text-zinc-800">{m.text}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
