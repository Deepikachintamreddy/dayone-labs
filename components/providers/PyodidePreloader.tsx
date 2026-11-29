"use client";

import { useEffect } from "react";
import { preloadPyodide, subscribePyodideStatus } from "@/lib/runner/pyodidePreload";
import { useDayOneStore } from "@/lib/store";

export function PyodidePreloader() {
  const profile = useDayOneStore((s) => s.profile);
  const setPyodideStatus = useDayOneStore((s) => s.setPyodideStatus);

  useEffect(() => {
    const unsub = subscribePyodideStatus((status) => {
      setPyodideStatus(status);
    });
    return unsub;
  }, [setPyodideStatus]);

  useEffect(() => {
    if (!profile) return;
    const timer = window.setTimeout(() => {
      preloadPyodide(false);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [profile]);

  return null;
}
