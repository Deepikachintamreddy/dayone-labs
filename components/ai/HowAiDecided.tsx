"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Info } from "lucide-react";
import type { AuditPayload } from "@/lib/types";
import { Badge } from "@/components/ui/badge";

export function HowAiDecided({ audit }: { audit?: AuditPayload | null }) {
  const [open, setOpen] = useState(false);

  if (!audit) return null;

  const sourceLabel =
    audit.source === "gemini"
      ? `Gemini (${audit.model})`
      : audit.source === "demo-cache"
      ? "Demo Cache (verified snapshot)"
      : "Deterministic Template Fallback";

  return (
    <div className="mt-3 rounded-xl border border-zinc-200 bg-zinc-50/80 text-xs text-zinc-700">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full items-center justify-between px-3 py-2 font-medium text-zinc-700 hover:text-zinc-950 cursor-pointer"
      >
        <span className="inline-flex items-center gap-1.5">
          <Info className="h-3.5 w-3.5 text-indigo-700" aria-hidden="true" />
          How the AI decided
        </span>
        <span className="inline-flex items-center gap-2">
          <Badge variant={audit.usedFallback ? "outline" : "indigo"}>
            {sourceLabel}
          </Badge>
          {open ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </span>
      </button>

      {open && (
        <div className="border-t border-zinc-200 px-3 py-2.5 space-y-1.5">
          <p className="text-[11px] text-zinc-500">
            Exact student data and deterministic engine facts passed in this request:
          </p>
          <ul className="space-y-1">
            {audit.auditInputs.map((item, idx) => (
              <li key={`${item.label}_${idx}`} className="flex flex-wrap gap-1.5">
                <span className="font-semibold text-zinc-800">{item.label}:</span>
                <span className="text-zinc-700">{item.value}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
