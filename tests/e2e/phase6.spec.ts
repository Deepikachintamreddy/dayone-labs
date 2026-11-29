import { expect, test } from "@playwright/test";

test.describe("Phase 6 Dashboard, Standup & Replanning", () => {
  test("Dashboard displays 3 questions + SVG journey map, and exam-week standup triggers Arjun hint + Sprint Diff", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");
    await page.getByRole("button", { name: "Try Example 3" }).first().click();
    await expect(page).toHaveURL(/\/channels\/welcome/, { timeout: 15_000 });

    // Generate Sprint Plan first
    await page.goto("/board");
    await page.getByRole("button", { name: "Generate Sprint Plan" }).click();
    await expect(page.getByText("Plan at a glance")).toBeVisible({
      timeout: 15_000,
    });

    // Dashboard checks
    await page.goto("/dashboard");
    await expect(page.getByText("Where you stand")).toBeVisible();
    await expect(page.getByText("Where you're going")).toBeVisible();
    await expect(page.getByText("What's next")).toBeVisible();
    await expect(page.getByText("Career Journey Map")).toBeVisible();
    await expect(page.getByText("Readiness History")).toBeVisible();
    await page.screenshot({
      path: "docs/screenshots/phase6-dashboard.png",
      fullPage: false,
    });

    // Standup with exam week + 3 hours + SQL join ticket blocker
    await page.goto("/channels/standup");
    await page.locator("#su-yesterday").fill("Worked on Python basics");
    await page.locator("#su-today").fill("Finish SQL join ticket");
    await page
      .locator("#su-blockers")
      .fill("exams this week, only 3 hours, stuck on the SQL join ticket");
    await page.locator("#su-hours").fill("3");
    await page.getByRole("button", { name: "Post Standup" }).click();

    await expect(
      page.getByText(/I've updated your sprint \(Sprint Diff\)/)
    ).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/Arjun's hint on DL-207/)).toBeVisible();
    await page.screenshot({
      path: "docs/screenshots/phase6-standup-diff.png",
      fullPage: false,
    });

    await page.getByRole("button", { name: "Accept Updated Sprint" }).click();
    await expect(
      page.getByText(/Updated sprint plan accepted/)
    ).toBeVisible();

    // Mobile 390px check
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/dashboard");
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(hasOverflow).toBe(false);

    expect(errors).toEqual([]);
  });
});
