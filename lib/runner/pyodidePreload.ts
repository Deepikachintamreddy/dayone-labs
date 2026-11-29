"use client";

type StatusListener = (status: "idle" | "loading" | "ready" | "error") => void;

let workerInstance: Worker | null = null;
let currentStatus: "idle" | "loading" | "ready" | "error" = "idle";
const listeners = new Set<StatusListener>();

function notify(next: "idle" | "loading" | "ready" | "error") {
  currentStatus = next;
  for (const fn of listeners) {
    fn(next);
  }
}

export function subscribePyodideStatus(fn: StatusListener): () => void {
  listeners.add(fn);
  fn(currentStatus);
  return () => {
    listeners.delete(fn);
  };
}

export function getPyodideWorker(): Worker | null {
  if (typeof window === "undefined" || typeof Worker === "undefined") {
    return null;
  }
  if (!workerInstance) {
    workerInstance = new Worker("/workers/pyodide.worker.js");
  }
  return workerInstance;
}

export function resetPyodideWorker(): void {
  if (workerInstance) {
    workerInstance.terminate();
    workerInstance = null;
  }
  notify("idle");
}

export function preloadPyodide(forceRetry = false): void {
  if (typeof window === "undefined") return;
  if (!forceRetry && (currentStatus === "loading" || currentStatus === "ready")) {
    return;
  }
  const worker = getPyodideWorker();
  if (!worker) {
    notify("error");
    return;
  }

  notify("loading");
  const handleStatus = (event: MessageEvent) => {
    const data = event.data as { type?: string; status?: string } | undefined;
    if (data?.type === "status") {
      if (data.status === "ready") {
        notify("ready");
        worker.removeEventListener("message", handleStatus);
      } else if (data.status === "error") {
        notify("error");
        worker.removeEventListener("message", handleStatus);
      }
    }
  };
  worker.addEventListener("message", handleStatus);
  worker.addEventListener(
    "error",
    () => {
      notify("error");
    },
    { once: true }
  );
  worker.postMessage({ id: "preload", type: "preload" });
}
