import { expect, test } from "@playwright/test";

test.describe("Phase 3 Career Explorer & Rotation Week", () => {
  test("Explore shows 12 roles across 9 teams and Example 1 Rotation produces exact Career Snapshot", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    await page.setViewportSize({ width: 1280, height: 850 });
    await page.goto("/");
    await page.getByRole("button", { name: "Try Example 1" }).first().click();
    await expect(page).toHaveURL(/\/channels\/welcome/);

    // Career Explorer
    await page.goto("/explore");
    await expect(page.getByText("12 Roles • 9 DayOne Labs Teams")).toBeVisible();
    await expect(page.getByText("AI/ML Engineer").first()).toBeVisible();
    await expect(page.getByText("Technical Product Manager").first()).toBeVisible();

    // Open Why you popover
    await page.getByRole("button", { name: "Why you" }).first().click();
    await expect(page.getByText(/Deterministic Fit Breakdown/)).toBeVisible();
    await page.screenshot({
      path: "docs/screenshots/phase3-explore-desktop.png",
      fullPage: false,
    });

    // Rotation Week
    await page.goto("/rotation");
    await expect(page.getByText("Quick Check (~10m)")).toBeVisible();

    // First day should start with fast SQL ticket DL-108
    await expect(page.getByText("DL-108").first()).toBeVisible();

    // Rate enjoyment
    await page.getByRole("button", { name: /5\/5 Loved it!/ }).first().click();

    // Compute Career Match
    await page
      .getByRole("button", { name: "Get Career Snapshot from Riya" })
      .click();

    await expect(page.getByText("Career Snapshot").first()).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByText("Early estimate (Quick Check)")).toBeVisible();
    await expect(page.getByText("Recommended Career Paths")).toBeVisible();
    await expect(page.getByText("AI/ML Engineer").first()).toBeVisible();
    await expect(page.getByText("Data Scientist").first()).toBeVisible();
    await expect(page.getByText("Recommended Skills")).toBeVisible();
    await expect(page.getByText("Python").first()).toBeVisible();
    await expect(page.getByText("Statistics").first()).toBeVisible();
    await expect(page.getByText("Linear Algebra").first()).toBeVisible();
    await expect(page.getByText("ML Fundamentals").first()).toBeVisible();
    await expect(page.getByText("Suggested Next Step")).toBeVisible();
    await expect(page.getByText("Suggested Action")).toBeVisible();
    await expect(page.getByText("How the AI decided")).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(250);

    await page.screenshot({
      path: "docs/screenshots/phase3-career-snapshot.png",
      fullPage: false,
    });

    // Mobile 390px check
    await page.setViewportSize({ width: 390, height: 844 });
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(hasOverflow).toBe(false);

    expect(errors).toEqual([]);
  });
});
