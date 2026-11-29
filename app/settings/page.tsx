"use client";

import { useState } from "react";
import { Download, RotateCcw, Upload } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useDayOneStore } from "@/lib/store";

export default function SettingsPage() {
  const store = useDayOneStore();
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleExport = () => {
    const payload = {
      profile: store.profile,
      ticketEvidence: store.ticketEvidence,
      proofChecks: store.proofChecks,
      sprints: store.sprints,
      xpEvents: store.xpEvents,
      projects: store.projects,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "dayone-workspace.json";
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg("Workspace JSON exported.");
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Record<string, unknown>;
      store.importState(parsed);
      setStatusMsg("Workspace imported successfully.");
    } catch {
      setStatusMsg("Could not parse JSON file.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
          Settings &amp; Workspace Data
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Your progress stays locally in your browser. Export or import JSON
          anytime.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Workspace Backup &amp; Reset</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={handleExport}>
              <Download className="h-4 w-4" aria-hidden="true" />
              Export JSON
            </Button>

            <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-zinc-300 bg-white px-4 text-sm font-medium text-zinc-900 hover:bg-zinc-50">
              <Upload className="h-4 w-4" aria-hidden="true" />
              Import JSON
              <input
                type="file"
                accept="application/json"
                onChange={handleImport}
                className="sr-only"
              />
            </label>

            <Button
              variant="destructive"
              onClick={() => {
                store.resetWorkspace();
                setStatusMsg("Workspace reset.");
              }}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset Workspace
            </Button>
          </div>

          {statusMsg && (
            <p className="text-sm font-medium text-emerald-700">{statusMsg}</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
