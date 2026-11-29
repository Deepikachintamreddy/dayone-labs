"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound, X } from "lucide-react";
import { useDayOneStore } from "@/lib/store";

export function DemoModeBanner() {
  const router = useRouter();
  const [isPublicPreview, setIsPublicPreview] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const loadExample = useDayOneStore((s) => s.loadExample);
  const setTourStep = useDayOneStore((s) => s.setTourStep);
  const tourStep = useDayOneStore((s) => s.tourStep);

  useEffect(() => {
    let active = true;
    fetch("/api/health")
      .then((res) => res.json())
      .then((data: { geminiConfigured?: boolean }) => {
        if (active) setIsPublicPreview(data.geminiConfigured === false);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  if (!isPublicPreview || dismissed) return null;

  return (
    <div
      role="status"
      className="border-b border-amber-200 bg-amber-50/90 px-4 py-2 text-xs text-amber-950 sm:px-6"
    >
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2">
        <div className="flex items-start sm:items-center gap-2 min-w-0">
          <KeyRound className="h-3.5 w-3.5 shrink-0 text-amber-700 mt-0.5 sm:mt-0" aria-hidden="true" />
          <p className="leading-snug">
            <strong>Free-Tier API Notice:</strong> Public live AI calls are
            disabled because Gemini free-tier quotas exhaust quickly. Please go
            through the{" "}
            <button
              type="button"
              onClick={() => {
                if (tourStep === null) {
                  loadExample("example_1", true);
                  setTourStep(0);
                  router.push("/join");
                }
              }}
              className="font-semibold underline hover:text-amber-800 cursor-pointer"
            >
              Judge Demo (Examples 1-3)
            </button>
            , or{" "}
            <Link
              href="/settings#api-key"
              className="font-semibold underline hover:text-amber-800"
            >
              use your own API key
            </Link>{" "}
            in <code className="font-mono text-[11px]">.env.local</code> to
            explore custom inputs.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss API limit notice"
          className="rounded-md p-1 text-amber-700 hover:bg-amber-200/60 hover:text-amber-950 cursor-pointer"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
