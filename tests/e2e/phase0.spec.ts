import { expect, test } from "@playwright/test";

test.describe("Phase 0 Foundation Smoke Tests", () => {
  test("Landing page, Example 1 & 2 flows, 390px mobile layout, and zero console errors", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await expect(page.getByText("Start working in it.")).toBeVisible();
    await expect(page.getByText("1. Where do I stand?")).toBeVisible();
    await expect(page.getByText("2. Where do I want to go?")).toBeVisible();
    await expect(page.getByText("3. What do I do next?")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "For Judges: 3 minute tour" })
    ).toHaveCount(0);

    await page.screenshot({
      path: "docs/screenshots/phase0-landing-desktop.png",
      fullPage: true,
    });

    // Example 1 flow
    await page.getByRole("button", { name: "Try Example 1" }).first().click();
    await expect(page).toHaveURL(/\/channels\/welcome/);
    await expect(page.getByText("Ananya Verma").first()).toBeVisible();
    await page.screenshot({
      path: "docs/screenshots/phase0-workspace-example1.png",
      fullPage: false,
    });

    // Example 2 flow
    await page.goto("/");
    await page.getByRole("button", { name: "Try Example 2" }).first().click();
    await expect(page).toHaveURL(/\/channels\/welcome/);
    await expect(page.getByText("Rohan Kulkarni").first()).toBeVisible();

    // Check health route
    const res = await page.request.get("/api/health");
    expect(res.ok()).toBe(true);
    const body = (await res.json()) as { ok: boolean };
    expect(body.ok).toBe(true);

    // Check mobile 390px layout has no horizontal overflow
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(hasOverflow).toBe(false);
    await page.screenshot({
      path: "docs/screenshots/phase0-landing-mobile.png",
      fullPage: true,
    });

    expect(errors).toEqual([]);
  });
});
