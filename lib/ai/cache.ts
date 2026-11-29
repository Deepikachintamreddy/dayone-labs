/**
 * Deterministic djb2 string hash for AI response caching keys.
 */
export function hashInput(input: unknown): string {
  const str = typeof input === "string" ? input : JSON.stringify(input);
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash) ^ str.charCodeAt(i);
  }
  return `h_${(hash >>> 0).toString(36)}`;
}

const STORAGE_PREFIX = "dayone_ai_cache_";

export function readClientAiCache<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${key}`);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function writeClientAiCache<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${key}`, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors cleanly
  }
}
