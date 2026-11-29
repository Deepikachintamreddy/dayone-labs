"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Cpu, Download, FastForward, KeyRound, Loader2, RotateCcw, Upload, XCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useDayOneStore } from "@/lib/store";
import { preloadPyodide } from "@/lib/runner/pyodidePreload";

export default function SettingsPage() {
  const store = useDayOneStore();
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [sqlAssetOk, setSqlAssetOk] = useState<"checking" | "ready" | "error">("checking");
  const [geminiConfigured, setGeminiConfigured] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/wasm/sql-wasm.wasm", { method: "HEAD" })
      .then((res) => {
        if (active) setSqlAssetOk(res.ok ? "ready" : "error");
      })
      .catch(() => {
        if (active) setSqlAssetOk("error");
      });
    fetch("/api/health")
      .then((res) => res.json())
      .then((data: { geminiConfigured?: boolean }) => {
        if (active) setGeminiConfigured(Boolean(data.geminiConfigured));
      })
      .catch(() => {
        if (active) setGeminiConfigured(false);
      });
    return () => {
      active = false;
    };
  }, []);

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

      {/* Exam Mode */}
      {store.profile && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Exam Mode (Pause Streak Safely)</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-sm font-medium text-zinc-900">
                {store.profile.examMode
                  ? "Exam Mode is Active — weekly load reduced and streak paused (up to 21 days)."
                  : "University exams coming up? Reduce sprint hours without losing your streak."}
              </div>
              <p className="text-xs text-zinc-600">
                Current pace: {store.profile.hoursPerWeek}h/week
              </p>
            </div>
            <Button
              variant={store.profile.examMode ? "outline" : "amber"}
              onClick={() => {
                if (!store.profile) return;
                const nextExam = !store.profile.examMode;
                store.updateProfile({
                  examMode: nextExam,
                  examModeSince: nextExam ? new Date().toISOString() : undefined,
                  hoursPerWeek: nextExam
                    ? Math.max(2, Math.min(4, Math.floor(store.profile.hoursPerWeek / 2)))
                    : 8,
                });
                setStatusMsg(
                  nextExam
                    ? "Exam Mode enabled — streak paused safely and load reduced."
                    : "Exam Mode turned off — back to regular pace!"
                );
              }}
            >
              {store.profile.examMode ? "Turn Off Exam Mode" : "Enable Exam Mode"}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Gemini API Key & Free-Tier Notice */}
      <Card id="api-key">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-amber-700" aria-hidden="true" />
            Gemini API Key &amp; Free-Tier Notice
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-zinc-700">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {geminiConfigured
                ? "Live Gemini API key is active on this server."
                : "API calls on the public demo are paused to prevent Gemini free-tier limit errors. Try Examples 1-3 or For Judges: 3 minute tour cleanly from cache."}
            </span>
            <Badge variant={geminiConfigured ? "emerald" : "amber"}>
              {geminiConfigured ? "Live Key Active" : "Use API Key for Custom AI"}
            </Badge>
          </div>
          {!geminiConfigured && (
            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 font-mono text-xs text-zinc-800 space-y-1">
              <div className="font-semibold text-zinc-900">
                To explore custom profiles with live AI locally:
              </div>
              <div>1. Copy .env.example to .env.local</div>
              <div>2. Set GEMINI_API_KEY=your_free_google_ai_studio_key</div>
              <div>3. Restart npm run dev or npm run start</div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Browser Code Runtimes */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Cpu className="h-4 w-4 text-indigo-700" aria-hidden="true" />
            In-Browser Code Runtimes
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3.5">
            <div>
              <div className="text-sm font-semibold text-zinc-900">
                Python Runtime (Pyodide Web Worker)
              </div>
              <p className="text-xs text-zinc-600">
                Preloads automatically after joining so Python tickets run locally in your browser.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {store.pyodideStatus === "ready" && (
                <Badge variant="emerald" className="gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Ready
                </Badge>
              )}
              {store.pyodideStatus === "loading" && (
                <Badge variant="indigo" className="gap-1">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  Preloading...
                </Badge>
              )}
              {store.pyodideStatus === "idle" && (
                <Badge variant="outline">Idle</Badge>
              )}
              {store.pyodideStatus === "error" && (
                <Badge variant="red" className="gap-1">
                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Blocked / Offline
                </Badge>
              )}
              {(store.pyodideStatus === "idle" || store.pyodideStatus === "error") && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => preloadPyodide(true)}
                >
                  {store.pyodideStatus === "error" ? "Retry" : "Preload Now"}
                </Button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3.5">
            <div>
              <div className="text-sm font-semibold text-zinc-900">
                SQL Runtime (sql.js WASM)
              </div>
              <p className="text-xs text-zinc-600">
                Local SQLite WebAssembly asset at <code className="text-zinc-800">/wasm/sql-wasm.wasm</code>.
              </p>
            </div>
            {sqlAssetOk === "ready" ? (
              <Badge variant="emerald" className="gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Asset Ready
              </Badge>
            ) : sqlAssetOk === "checking" ? (
              <Badge variant="outline">Checking...</Badge>
            ) : (
              <Badge variant="red">Asset Missing</Badge>
            )}
          </div>
        </CardContent>
      </Card>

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

            {store.profile && (
              <Button
                variant="amber"
                onClick={() => {
                  const res = store.fastForwardWeek();
                  setStatusMsg(
                    `Fast-forwarded Sprint ${res.completedSprint} (${res.itemsCompleted} items done, ${res.passedSkill} proof check passed). Check Dashboard, #kudos, or Standup!`
                  );
                }}
              >
                <FastForward className="h-4 w-4" aria-hidden="true" />
                Fast forward a week (Demo Only)
              </Button>
            )}
          </div>

          {statusMsg && (
            <p className="text-sm font-medium text-emerald-700">{statusMsg}</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
