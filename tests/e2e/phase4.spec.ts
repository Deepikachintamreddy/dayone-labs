import { expect, test } from "@playwright/test";

test.describe("Phase 4 Performance Review & Gap Snapshot", () => {
  test("Example 2 shows Frontend Fundamentals under Existing Skills and React, Backend Development, REST APIs, Databases, Git under Skills to Develop", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");
    await page.getByRole("button", { name: "Try Example 2" }).first().click();
    await expect(page).toHaveURL(/\/channels\/welcome/, { timeout: 15_000 });

    await page.goto("/review");
    await expect(page.getByText("Gap Snapshot")).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText("0%", { exact: true })).toBeVisible();
    await expect(page.getByText("Existing Skills")).toBeVisible();
    await expect(page.getByText("Frontend Fundamentals", { exact: true })).toBeVisible();
    await expect(page.getByText("Skills to Develop")).toBeVisible();
    await expect(page.getByText("React").first()).toBeVisible();
    await expect(page.getByText("Backend Development").first()).toBeVisible();
    await expect(page.getByText("REST APIs").first()).toBeVisible();
    await expect(page.getByText("Databases").first()).toBeVisible();
    await expect(page.getByText("Git").first()).toBeVisible();
    await expect(page.getByText("Identified Gap")).toBeVisible();
    await expect(page.getByText("Recommended Next Step")).toBeVisible();
    await expect(page.getByText("Let's build this up").first()).toBeVisible();
    await expect(page.getByText("How the AI decided")).toBeVisible();

    await page.screenshot({
      path: "docs/screenshots/phase4-gap-snapshot.png",
      fullPage: false,
    });

    // Scroll to radar chart & skill groups
    await page.getByText("Verified vs Self-Rated vs Target Levels").scrollIntoViewIfNeeded();
    await expect(page.locator(".recharts-responsive-container")).toBeVisible();
    await page.screenshot({
      path: "docs/screenshots/phase4-radar-and-groups.png",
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
