import { GoogleGenAI } from "@google/genai";
import type { ZodType } from "zod";
import { DEMO_CACHE, EXAMPLES } from "@/lib/data";

export const DEMO_MODE_BLOCKED_MESSAGE =
  "Live AI is turned off on this public demo. Try Example 1, 2 or 3, or run locally with a free Gemini key.";

export function isLiveGeminiEnabled(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

export function detectExampleId(
  profile?: { id?: string; name?: string } | null,
  explicitExampleId?: string | null
): string | null {
  if (
    explicitExampleId === "example_1" ||
    explicitExampleId === "example_2" ||
    explicitExampleId === "example_3"
  ) {
    return explicitExampleId;
  }
  if (profile?.id) {
    const stripped = profile.id.replace(/^student_/, "");
    if (
      stripped === "example_1" ||
      stripped === "example_2" ||
      stripped === "example_3"
    ) {
      return stripped;
    }
  }
  if (profile?.name) {
    const match = EXAMPLES.find(
      (ex) => ex.profile.name.toLowerCase() === profile.name!.trim().toLowerCase()
    );
    if (match) return match.id;
  }
  return null;
}

export interface CallGeminiOptions<T> {
  taskKey: string;
  systemPrompt: string;
  userPrompt: string;
  schema: ZodType<T>;
  responseJsonSchema?: Record<string, unknown>;
  exampleId?: string | null;
  demoCacheSubKey?: string;
  fallback: () => T;
  /** Allow injecting mock raw generator in unit tests */
  mockGenerate?: (prompt: string, attempt: number) => Promise<string>;
}

export interface CallGeminiResult<T> {
  data: T;
  source: "gemini" | "demo-cache" | "fallback";
  usedFallback: boolean;
  demoBlocked?: boolean;
  firstTryValid: boolean;
  model: string;
  errorMessage?: string;
}

// Simple in-process FIFO queue for gentle rate-limit throttling
let queueTail: Promise<void> = Promise.resolve();
let lastCallTimestamp = 0;
const MIN_GAP_MS = 350;

function enqueueThrottled<T>(fn: () => Promise<T>): Promise<T> {
  const next = queueTail.then(async () => {
    const now = Date.now();
    const waitMs = Math.max(0, MIN_GAP_MS - (now - lastCallTimestamp));
    if (waitMs > 0) {
      await new Promise((r) => setTimeout(r, waitMs));
    }
    lastCallTimestamp = Date.now();
    return fn();
  });
  queueTail = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

function isRateLimitError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.includes("429") || msg.toLowerCase().includes("rate limit") || msg.toLowerCase().includes("quota");
}

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

function lookupDemoCache<T>(
  taskKey: string,
  schema: ZodType<T>,
  exampleId?: string | null,
  subKey?: string
): T | null {
  if (!exampleId) return null;
  const exampleBucket = DEMO_CACHE[exampleId];
  if (!exampleBucket || typeof exampleBucket !== "object") return null;
  const record = exampleBucket as Record<string, unknown>;
  const taskEntry = record[taskKey];
  if (!taskEntry) return null;
  const candidate =
    subKey && typeof taskEntry === "object"
      ? (taskEntry as Record<string, unknown>)[subKey] ??
        (taskEntry as Record<string, unknown>)._default
      : taskEntry;
  if (!candidate) return null;
  const parsed = schema.safeParse(candidate);
  return parsed.success ? parsed.data : null;
}

/**
 * Calls Gemini in JSON mode with Zod validation, 1 validation-error retry,
 * 429 exponential backoff, queue throttling, and demo-cache / Demo Mode gating.
 */
export async function callGeminiJSON<T>(
  options: CallGeminiOptions<T>
): Promise<CallGeminiResult<T>> {
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  // Demo Mode: when GEMINI_API_KEY is missing, serve Examples 1-3 from demo-cache.json
  // and block other inputs with the explicit Demo Mode notice.
  if (!options.mockGenerate && !apiKey) {
    const cached = lookupDemoCache(
      options.taskKey,
      options.schema,
      options.exampleId,
      options.demoCacheSubKey
    );
    if (cached) {
      return {
        data: cached,
        source: "demo-cache",
        usedFallback: true,
        firstTryValid: false,
        model,
      };
    }
    return {
      data: options.fallback(),
      source: "fallback",
      usedFallback: true,
      demoBlocked: true,
      firstTryValid: false,
      model,
      errorMessage: DEMO_MODE_BLOCKED_MESSAGE,
    };
  }

  const invokeModel = async (prompt: string, attempt: number): Promise<string> => {
    if (options.mockGenerate) {
      return options.mockGenerate(prompt, attempt);
    }
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not configured on the server");
    }

    return enqueueThrottled(async () => {
      const ai = new GoogleGenAI({ apiKey });
      let lastErr: unknown;
      for (let retry429 = 0; retry429 < 3; retry429++) {
        try {
          const response = await ai.models.generateContent({
            model,
            contents: prompt,
            config: {
              systemInstruction: options.systemPrompt,
              responseMimeType: "application/json",
              ...(options.responseJsonSchema
                ? { responseJsonSchema: options.responseJsonSchema }
                : {}),
              temperature: 0.35,
            },
          });
          const text = response.text ?? "";
          if (!text.trim()) {
            throw new Error("Empty response from Gemini");
          }
          return text;
        } catch (err) {
          lastErr = err;
          if (isRateLimitError(err) && retry429 < 2) {
            const backoffMs = retry429 === 0 ? 1000 : 2500;
            await new Promise((r) => setTimeout(r, backoffMs));
            continue;
          }
          throw err;
        }
      }
      throw lastErr;
    });
  };

  let lastValidationError = "";
  let firstTryValid = false;

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const prompt =
        attempt === 1
          ? options.userPrompt
          : `${options.userPrompt}\n\nPREVIOUS OUTPUT FAILED VALIDATION:\n${lastValidationError}\nFix the JSON so it strictly matches the schema.`;

      const rawText = await invokeModel(prompt, attempt);
      const cleaned = stripJsonFences(rawText);
      const parsedJson: unknown = JSON.parse(cleaned);
      const validated = options.schema.safeParse(parsedJson);

      if (validated.success) {
        if (attempt === 1) firstTryValid = true;
        return {
          data: validated.data,
          source: "gemini",
          usedFallback: false,
          firstTryValid,
          model,
        };
      }

      lastValidationError = validated.error.issues
        .map((iss) => `${iss.path.join(".")}: ${iss.message}`)
        .join("; ");
    } catch (err) {
      lastValidationError = err instanceof Error ? err.message : String(err);
      // If API key is missing or network/quota failed outright, break to fallback immediately
      if (
        lastValidationError.includes("GEMINI_API_KEY") ||
        isRateLimitError(err)
      ) {
        break;
      }
    }
  }

  // Fallback 1: demo-cache for the 3 example personas
  const cached = lookupDemoCache(
    options.taskKey,
    options.schema,
    options.exampleId,
    options.demoCacheSubKey
  );
  if (cached) {
    return {
      data: cached,
      source: "demo-cache",
      usedFallback: true,
      firstTryValid: false,
      model,
      errorMessage: lastValidationError,
    };
  }

  // Fallback 2: deterministic template fallback (never claims to be AI-written)
  const friendlyError =
    lastValidationError &&
    (lastValidationError.includes("429") ||
      lastValidationError.toLowerCase().includes("rate limit") ||
      lastValidationError.toLowerCase().includes("quota"))
      ? "Free-tier Gemini API limit exceeded. Please go through the Judge Demo (Examples 1, 2 or 3), or use your own Gemini API key in .env.local."
      : lastValidationError;

  return {
    data: options.fallback(),
    source: "fallback",
    usedFallback: true,
    firstTryValid: false,
    model,
    errorMessage: friendlyError,
  };
}

/**
 * Filters an array of IDs strictly to those present in an allowed Set.
 */
export function filterValidIds(ids: string[], allowed: Set<string>): string[] {
  return Array.from(new Set(ids.filter((id) => allowed.has(id))));
}
