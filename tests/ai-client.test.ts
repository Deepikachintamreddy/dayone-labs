import { describe, expect, it } from "vitest";
import { z } from "zod";
import { callGeminiJSON, filterValidIds } from "@/lib/ai/client";

describe("AI Client Wrapper", () => {
  const TestSchema = z.object({
    roleId: z.string().min(1),
    reason: z.string().min(5),
  });

  it("succeeds on first valid JSON output", async () => {
    const res = await callGeminiJSON({
      taskKey: "test",
      systemPrompt: "sys",
      userPrompt: "user",
      schema: TestSchema,
      fallback: () => ({ roleId: "fallback", reason: "fallback reason" }),
      mockGenerate: async () =>
        JSON.stringify({ roleId: "ai_ml_engineer", reason: "Strong Python fit" }),
    });
    expect(res.source).toBe("gemini");
    expect(res.firstTryValid).toBe(true);
    expect(res.data.roleId).toBe("ai_ml_engineer");
  });

  it("retries once with validation error when first output fails Zod", async () => {
    let seenRetryError = false;
    const res = await callGeminiJSON({
      taskKey: "test",
      systemPrompt: "sys",
      userPrompt: "user",
      schema: TestSchema,
      fallback: () => ({ roleId: "fallback", reason: "fallback reason" }),
      mockGenerate: async (prompt, attempt) => {
        if (attempt === 1) {
          return JSON.stringify({ roleId: "", reason: "hi" });
        }
        seenRetryError = prompt.includes("PREVIOUS OUTPUT FAILED VALIDATION");
        return JSON.stringify({ roleId: "data_scientist", reason: "Fixed output" });
      },
    });
    expect(seenRetryError).toBe(true);
    expect(res.source).toBe("gemini");
    expect(res.firstTryValid).toBe(false);
    expect(res.data.roleId).toBe("data_scientist");
  });

  it("uses template fallback when both attempts fail", async () => {
    const res = await callGeminiJSON({
      taskKey: "test",
      systemPrompt: "sys",
      userPrompt: "user",
      schema: TestSchema,
      fallback: () => ({ roleId: "fallback_role", reason: "Deterministic template" }),
      mockGenerate: async () => "not-json",
    });
    expect(res.source).toBe("fallback");
    expect(res.usedFallback).toBe(true);
    expect(res.data.roleId).toBe("fallback_role");
  });

  it("filterValidIds strips hallucinated IDs", () => {
    const allowed = new Set(["python", "sql"]);
    expect(filterValidIds(["python", "hallucinated_skill", "sql", "python"], allowed)).toEqual([
      "python",
      "sql",
    ]);
  });
});
