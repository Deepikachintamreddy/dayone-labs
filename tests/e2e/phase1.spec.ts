import { expect, test } from "@playwright/test";

test.describe("Phase 1 Onboarding & Welcome Workspace", () => {
  test("4-step /join form submits into #welcome with sequential persona messages and HowAiDecided", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/join");

    // Step 1: About you
    await page.getByLabel("Full Name *").fill("Priya Nair");
    await page.getByLabel("Degree *").fill("B.Tech");
    await page.getByLabel("Branch / Stream *").fill("Computer Science");
    await page.getByRole("button", { name: "Next" }).click();

    // Step 2: What you know
    await page.getByLabel("Search skills").fill("Python");
    await page.getByRole("button", { name: "Python" }).click();
    await expect(page.getByText("2 — Basics")).toBeVisible();
    await page.getByRole("button", { name: "Next" }).click();

    // Step 3: What excites you
    await page.getByRole("button", { name: "Artificial Intelligence" }).click();
    await page.getByRole("button", { name: "Next" }).click();

    // Step 4: Your time
    await page.screenshot({
      path: "docs/screenshots/phase1-join-step4.png",
      fullPage: false,
    });
    await page.getByRole("button", { name: "Enter DayOne Labs" }).click();

    await expect(page).toHaveURL(/\/channels\/welcome/, { timeout: 15_000 });
    const healthRes = await page.request.get("/api/health");
    const health = (await healthRes.json()) as { geminiConfigured: boolean };
    if (health.geminiConfigured) {
      await expect(page.getByText("Meera").first()).toBeVisible({ timeout: 10_000 });
      await expect(page.getByText("Riya").first()).toBeVisible({ timeout: 10_000 });
      await expect(page.getByText("Arjun").first()).toBeVisible({ timeout: 10_000 });
      await expect(page.getByText("How the AI decided")).toBeVisible({ timeout: 10_000 });
    } else {
      await expect(
        page.getByText(
          "Live AI is turned off on this public demo. Try Example 1, 2 or 3, or run locally with a free Gemini key."
        )
      ).toBeVisible({ timeout: 10_000 });
    }

    await page.screenshot({
      path: "docs/screenshots/phase1-welcome-desktop.png",
      fullPage: false,
    });

    // Settings checks: sql-wasm.wasm asset ready
    await page.goto("/settings");
    await expect(page.getByText("Asset Ready")).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("Example 1 & Example 2 buttons fill and submit straight to #welcome and work at 390px", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/");
    await expect(page.getByText("9 engineering and product teams")).toBeVisible();

    await page.getByRole("button", { name: "Try Example 1" }).first().click();
    await expect(page).toHaveURL(/\/channels\/welcome/, { timeout: 15_000 });
    await expect(page.getByText("Ananya Verma").first()).toBeVisible();
    await expect(page.getByText("Meera").first()).toBeVisible({ timeout: 10_000 });

    // Example 2 flow
    await page.goto("/");
    await page.getByRole("button", { name: "Try Example 2" }).first().click();
    await expect(page).toHaveURL(/\/channels\/welcome/, { timeout: 15_000 });
    await expect(page.getByText("Rohan Kulkarni").first()).toBeVisible();
    await expect(page.getByText("Meera").first()).toBeVisible({ timeout: 10_000 });

    // Mobile 390px check
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/join");
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(hasOverflow).toBe(false);
    await page.screenshot({
      path: "docs/screenshots/phase1-join-mobile.png",
      fullPage: true,
    });

    expect(errors).toEqual([]);
  });
});
