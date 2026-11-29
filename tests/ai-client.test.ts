import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  callGeminiJSON,
  DEMO_MODE_BLOCKED_MESSAGE,
  detectExampleId,
  filterValidIds,
} from "@/lib/ai/client";
import { TICKET_MAP } from "@/lib/data";
import { extractRequiredIdentifiers } from "@/lib/ai/identifiers";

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

  it("extractRequiredIdentifiers captures exact function, table, and selector identifiers", () => {
    expect(extractRequiredIdentifiers(TICKET_MAP["DL-102"]!)).toContain("dedupe");
    expect(extractRequiredIdentifiers(TICKET_MAP["DL-108"]!)).toEqual(
      expect.arrayContaining(["users", "city", "user_count"])
    );
    expect(extractRequiredIdentifiers(TICKET_MAP["DL-117"]!)).toContain("countByStatus");
    expect(extractRequiredIdentifiers(TICKET_MAP["DL-113"]!)).toEqual(
      expect.arrayContaining(["profile-card", "role", "portfolio-link"])
    );
  });

  it("detectExampleId resolves explicit IDs, student IDs, and example names", () => {
    expect(detectExampleId(null, "example_2")).toBe("example_2");
    expect(detectExampleId({ id: "student_example_1" })).toBe("example_1");
    expect(detectExampleId({ name: "Meera Nair" })).toBe("example_3");
    expect(detectExampleId({ id: "custom_1", name: "Someone Else" })).toBeNull();
    expect(DEMO_MODE_BLOCKED_MESSAGE).toContain("Live AI is turned off");
  });
});
