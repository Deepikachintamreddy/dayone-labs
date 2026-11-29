import { expect, test } from "@playwright/test";

test.describe("Demo Mode (No API Key)", () => {
  test("Serves Examples 1, 2, 3 from demo-cache, displays Demo Mode badge, and blocks custom AI calls cleanly", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    const health = (await (await page.request.get("/api/health")).json()) as {
      geminiConfigured: boolean;
    };
    test.skip(
      health.geminiConfigured,
      "Demo Mode test only runs when GEMINI_API_KEY is not configured"
    );

    const exampleChecks = [
      { btn: "Try Example 1", name: "Ananya Verma" },
      { btn: "Try Example 2", name: "Rohan Kulkarni" },
      { btn: "Try Example 3", name: "Meera Nair" },
    ] as const;

    for (const ex of exampleChecks) {
      await page.goto("/");
      const welcomePromise = page.waitForResponse(
        (res) =>
          res.url().includes("/api/persona/welcome") &&
          res.request().method() === "POST"
      );
      await page.getByRole("button", { name: ex.btn }).first().click();
      await expect(page).toHaveURL(/\/channels\/welcome/);
      await expect(page.getByText("Demo Mode")).toBeVisible();
      await expect(page.getByText(ex.name).first()).toBeVisible();

      const resp = await welcomePromise;
      expect(resp.status()).toBe(200);
      const body = (await resp.json()) as { meta: { source: string } };
      expect(body.meta.source).toBe("demo-cache");

      await expect(page.getByText("How the AI decided")).toBeVisible({
        timeout: 10_000,
      });
    }

    // Confirm non-example user receives exact Demo Mode notice without crashing
    const blockedRes = await page.request.post("/api/persona/welcome", {
      data: {
        profile: {
          id: "custom_1",
          name: "Custom Student",
          degree: "B.Tech",
          branch: "CS",
          year: "2nd Year",
          experienceLevel: "beginner",
          selfRatings: {},
          interestTags: ["ai"],
          goalRoleId: "not_sure",
          hoursPerWeek: 8,
          targetWeeks: 12,
          avatarColor: "#4f46e5",
          examMode: false,
          createdAt: "2026-11-29T00:00:00.000Z",
        },
      },
    });
    expect(blockedRes.status()).toBe(200);
    const blockedJson = (await blockedRes.json()) as {
      error: string;
      demoMode: boolean;
    };
    expect(blockedJson.demoMode).toBe(true);
    expect(blockedJson.error).toBe(
      "Live AI is turned off on this public demo. Try Example 1, 2 or 3, or run locally with a free Gemini key."
    );

    expect(errors).toEqual([]);
  });
});
